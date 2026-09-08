# RESQ-MESH — BLE Mesh SOS Relay

An offline SOS network. When cell towers and internet are down, a phone's SOS hops
phone-to-phone over Bluetooth Low Energy until it reaches a device that still has
connectivity, which uploads it to the gateway.

| Technology | Used for |
| --- | --- |
| React Native | Mobile app interface |
| TypeScript | The JS-side bridge and offline queue |
| Kotlin | The BLE mesh engine (Android) |
| Android BLE | Peer-to-peer SOS transport |
| AsyncStorage | Holds SOS packets while offline |
| Python + FastAPI | Gateway server |
| Uvicorn | Runs the gateway |

---

## How the mesh works

Every phone runs **both** BLE roles at once — that symmetry is what makes it a mesh
rather than a set of one-way links:

- **Peripheral** — advertises the RESQ service UUID and hosts a GATT server exposing
  the packet characteristic, so other phones have somewhere to write.
- **Central** — scans for that same UUID, connects out, and subscribes to the
  characteristic for notifications.

When a packet arrives on either role it is de-duplicated (exact set + Bloom filter),
its TTL is decremented, and it is pushed back out on both roles — minus the peer it
came from. TTL starts at 7, so an SOS survives up to 7 hops.

**Every phone that hears an SOS also queues it for the gateway**, not just the phone
that sent it. That is what makes hopping worth anything: whichever node regains
internet first uploads on the original sender's behalf. The gateway de-duplicates by
message id, so several phones reporting the same SOS is expected and harmless — it
records `copies` and the lowest `min_ttl` seen.

### Wire format — 24 bytes, big-endian

```
0-1    Magic "RM"
2      Version (1)
3      Type (1 = SOS)
4-7    Message ID          uint32
8-11   Source Node ID      uint32
12-14  Latitude            int24, degrees * 10000
15-17  Longitude           int24, degrees * 10000
18-20  Timestamp           uint24, epoch seconds
21     TTL
22     Priority
23     Flags
```

Relays keep every byte unchanged except TTL. The pair *(Source Node ID, Message ID)*
is the message identity — a 32-bit ID alone can collide, so anything needing global
uniqueness should use a stronger scheme.

The BLE advertisement is only a discovery beacon; the 24-byte payload travels over the
GATT characteristic after connecting. Note that **the default ATT MTU of 23 leaves only
20 usable bytes**, so every link negotiates up to 64 before a packet moves.

**Known limitation:** the uint24 timestamp wraps roughly every 194 days. Fine for a
disaster-response window, not for long-lived archival.

### De-duplication

A relayed SOS arrives from several neighbours at once, so every node keeps the last 512
message ids exactly, backed by a rotating Bloom filter for older ones. The filter
rotates generations rather than filling up: a false positive would mean a *new* SOS is
mistaken for one already seen and silently dropped, so it must not degrade over time.

---

## Testing

There are four tiers, and the first three need no phones at all.

### 1. Gateway — pure Python, no device

```bash
cd server
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

Use `python -m uvicorn`, not bare `uvicorn`: pip installs `uvicorn.exe` into a per-user
Scripts directory that is often not on PATH, so the bare command fails with
"not recognized" even though the install succeeded.

In a second terminal:

```bash
cd server
python test_gateway.py
```

24 checks covering the packet codec (including int24 sign extension for southern and
western coordinates) and the gateway contract — duplicate handling, and rejection of
short packets, bad magic, unknown versions and malformed base64.

Swagger UI is at <http://localhost:8000/docs>. `GET /api/v1/sos` lists everything
received, which is the quickest way to confirm a phone reached the gateway.

### 2. Offline queue — JavaScript, no device

```bash
npm install
npm test
```

15 checks on `src/ResqMesh.ts`: an SOS is queued *and* broadcast, a failed upload
increments its attempt count, and after 10 attempts it is dropped instead of retrying
forever. Also covers relaying — an SOS heard from another phone is queued for the
gateway, queued only once no matter how many neighbours deliver it, and the queue is
bounded at 500 so an offline phone cannot fill its storage.

### 3. Packet + Bloom filter — JVM unit tests, no device

```bash
cd android
gradlew.bat testDebugUnitTest        # Windows
./gradlew testDebugUnitTest          # macOS / Linux
```

`ResqPacket` and `BloomFilter` are pure JVM classes, so they test without an emulator.
Covers roundtripping, coordinate extremes, the full uint32 ID range, malformed input,
and a simulated 7-hop TTL chain.

### 4. The real mesh — needs 3 physical Android phones

BLE advertising **does not work on emulators**. You need real hardware.

```bash
npm install
npm run android          # with one phone connected over USB
```

For the other two phones, build an APK once and side-load it:

```bash
npm run build:apk
# android/app/build/outputs/apk/debug/app-debug.apk
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

**The A → B → C hop test.** The point is proving C receives an SOS it cannot hear
directly, so the physical separation matters more than anything else:

1. Open the app on all three phones and tap **START MESH**. Grant the Bluetooth
   permissions when asked. The status pill turns green and the `Out`/`In` counters
   start climbing as peers connect.
2. Note each phone's node ID from the `Node` tile.
3. Put **A** and **C** far enough apart that they cannot see each other — different
   rooms, or opposite ends of a floor. Leave **B** in the middle, in range of both.
   If A and C can hear each other directly you have not tested relaying at all.
4. Tap **SEND SOS** on A.
5. Expected: **B** logs `SOS ... TTL 7` then `Relayed at TTL 6`. **C** logs
   `SOS ... TTL 6` — arriving with a decremented TTL, from A's node ID, is the proof
   it came via B.
6. The **Queue** tile on both B and C goes to 1. Either can now upload that SOS to the
   gateway on A's behalf, which is the whole point of relaying.

**Gateway upload.** On a phone with internet, set the gateway URL and tap
**FLUSH QUEUE**:

- Physical device: `http://<your-computer-LAN-IP>:8000` (run uvicorn with
  `--host 0.0.0.0`, and make sure your firewall allows the port)
- Emulator: `http://10.0.2.2:8000`

Then check `GET /api/v1/sos` on the server. A relayed SOS legitimately arrives from
several phones, so the record tracks `copies` and keeps the lowest `min_ttl` seen —
the lowest TTL means the longest path it travelled.

---

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `START MESH` fails with a permissions error | Permissions were denied. Grant Nearby devices / Location in app settings. |
| `ADVERTISE_ERROR` in the log | Some older or budget phones cannot advertise in peripheral mode at all. That phone can receive but never relay — use a different one as B. |
| Peers never connect | Bluetooth off, or the phones are out of range. Toggle Bluetooth and restart the mesh. |
| `ResqMeshModule is not linked` | Native code changed but only Metro reloaded. Rebuild with `npm run android`. |
| Nothing received on C | A and C are probably in direct range, so B was never needed — or check that B shows the SOS at all. |

---

## Layout

```
App.tsx                  Test UI - status tiles, controls, live event log
index.js                 RN entry point
src/ResqMesh.ts          JS bridge: permissions, offline queue, events
__tests__/               Jest tests for the offline queue
android/                 Android app
  .../ResqMeshEngine.kt  The mesh - GATT server + client, dedupe, TTL relay
  .../ResqPacket.kt      24-byte wire format
  .../BloomFilter.kt     Bounded-memory replay guard
  .../ResqMeshModule.kt  React Native bridge module
  app/src/test/          JVM unit tests
server/main.py           FastAPI gateway
server/test_gateway.py   Gateway + codec test suite
```

Android only — iOS is not implemented, since BLE peripheral mode there needs a
different approach.
