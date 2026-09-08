"""End-to-end checks for the RESQ-MESH gateway.

Start the server first, then run this against it:

    python -m uvicorn main:app --port 8000   # terminal 1
    python test_gateway.py                   # terminal 2

Uses only the standard library, so it needs nothing beyond requirements.txt.
The encode() below is a deliberate re-implementation of ResqPacket.kt: if the
Kotlin wire format and this file ever disagree, that is the bug.
"""

from __future__ import annotations

import base64
import json
import time
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8000"


# --------------------------------------------------------------- packet codec

def encode(msg_id, node_id, lat, lon, ts, ttl, pri, flags=0) -> bytes:
    """Mirror of ResqPacket.encode - 24 bytes, big-endian."""
    b = bytearray(24)
    b[0], b[1], b[2], b[3] = 0x52, 0x4D, 1, 1  # 'R', 'M', version, TYPE_SOS
    b[4:8] = msg_id.to_bytes(4, "big")
    b[8:12] = node_id.to_bytes(4, "big")
    b[12:15] = (int(lat * 10000) & 0xFFFFFF).to_bytes(3, "big")
    b[15:18] = (int(lon * 10000) & 0xFFFFFF).to_bytes(3, "big")
    b[18:21] = (ts & 0xFFFFFF).to_bytes(3, "big")
    b[21], b[22], b[23] = ttl, pri, flags
    return bytes(b)


def decode(b: bytes) -> dict:
    assert len(b) == 24 and b[0:2] == b"RM"

    def i24(raw):
        v = int.from_bytes(raw, "big")
        return v - 0x1000000 if v & 0x800000 else v

    return {
        "messageId": int.from_bytes(b[4:8], "big"),
        "nodeId": int.from_bytes(b[8:12], "big"),
        "lat": i24(b[12:15]) / 10000.0,
        "lon": i24(b[15:18]) / 10000.0,
        "ttl": b[21],
        "priority": b[22],
    }


def with_ttl(b: bytes, ttl: int) -> bytes:
    out = bytearray(b)
    out[21] = ttl
    return bytes(out)


# ------------------------------------------------------------------- harness

def request(method, path, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(
        BASE + path, data, {"Content-Type": "application/json"}, method=method
    )
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def post(message_id, packet):
    return request(
        "POST",
        "/api/v1/sos",
        {"message_id": message_id, "packet_b64": base64.b64encode(packet).decode()},
    )


results = []


def check(name, got, want):
    ok = got == want
    results.append(ok)
    print(f"  [{'PASS' if ok else 'FAIL'}] {name}")
    if not ok:
        print(f"         got  {got!r}\n         want {want!r}")


def main():
    print("\n--- packet codec (no server needed) ---")
    packet = encode(0xDEADBEEF, 0x12345678, 28.6139, 77.2090, int(time.time()), 7, 3)
    check("packet is exactly 24 bytes", len(packet), 24)

    d = decode(packet)
    check("messageId roundtrips", d["messageId"], 0xDEADBEEF)
    check("nodeId roundtrips", d["nodeId"], 0x12345678)
    check("ttl roundtrips", d["ttl"], 7)
    check("lat roundtrips (New Delhi)", d["lat"], 28.6139)
    check("lon roundtrips (New Delhi)", d["lon"], 77.2090)

    south = decode(encode(1, 1, -33.8688, -151.2093, 0, 7, 1))
    check("negative lat sign-extends (Sydney)", round(south["lat"], 4), -33.8688)
    check("negative lon sign-extends", round(south["lon"], 4), -151.2093)

    hopped = with_ttl(packet, 6)
    check("withTtl changes only ttl", decode(hopped)["ttl"], 6)
    check("withTtl preserves identity", decode(hopped)["messageId"], decode(packet)["messageId"])

    print("\n--- gateway contract ---")
    request("DELETE", "/api/v1/sos")

    status, body = request("GET", "/health")
    check("GET /health", (status, body["ok"]), (200, True))

    status, body = post("msg-001", packet)
    check("valid packet accepted", (status, body["accepted"], body["duplicate"]), (200, True, False))
    check("server decodes coordinates", round(body["decoded"]["lat"], 4), 28.6139)
    check("server decodes ttl", body["decoded"]["ttl"], 7)

    status, body = post("msg-001", with_ttl(packet, 5))
    check("replay flagged duplicate", (status, body["duplicate"]), (200, True))

    status, body = request("GET", "/api/v1/sos/msg-001")
    check("duplicate counted", body["copies"], 2)
    check("lowest ttl retained (longest path)", body["min_ttl"], 5)

    print("\n--- rejects malformed input ---")
    status, _ = post("bad-len", packet[:23])
    check("23-byte packet rejected", status, 400)

    status, _ = post("bad-magic", b"XM" + packet[2:])
    check("bad magic rejected", status, 400)

    status, _ = post("bad-version", packet[:2] + bytes([9]) + packet[3:])
    check("unknown version rejected", status, 400)

    status, _ = request(
        "POST", "/api/v1/sos", {"message_id": "bad-b64", "packet_b64": "not!valid!base64"}
    )
    check("malformed base64 rejected", status, 400)

    status, _ = request("GET", "/api/v1/sos/nope")
    check("unknown message_id is 404", status, 404)

    print("\n--- listing ---")
    status, body = request("GET", "/api/v1/sos")
    check("only valid packets stored", body["count"], 1)
    check("listing returns the record", body["items"][0]["message_id"], "msg-001")

    passed = sum(results)
    print(f"\n{passed}/{len(results)} passed\n")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
