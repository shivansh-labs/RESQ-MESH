/**
 * RESQ-MESH Backend Smoke Test Suite
 * Tests all core REST API endpoints and services locally.
 */

const axios = require("axios");
const http = require("http");

const BASE_URL = "http://localhost:8080";

function createTestPacketBase64(lat = 28.6139, lon = 77.209, msgId = 1001, nodeId = 2002) {
  const buf = Buffer.alloc(24);
  buf[0] = 0x52; // 'R'
  buf[1] = 0x4d; // 'M'
  buf[2] = 1;    // version
  buf[3] = 1;    // type SOS
  buf.writeUInt32BE(msgId, 4);
  buf.writeUInt32BE(nodeId, 8);

  // Lat int24
  const latInt = Math.round(lat * 10000);
  buf[12] = (latInt >> 16) & 0xff;
  buf[13] = (latInt >> 8) & 0xff;
  buf[14] = latInt & 0xff;

  // Lon int24
  const lonInt = Math.round(lon * 10000);
  buf[15] = (lonInt >> 16) & 0xff;
  buf[16] = (lonInt >> 8) & 0xff;
  buf[17] = lonInt & 0xff;

  // Timestamp uint24
  const ts = Math.floor(Date.now() / 1000) & 0xffffff;
  buf[18] = (ts >> 16) & 0xff;
  buf[19] = (ts >> 8) & 0xff;
  buf[20] = ts & 0xff;

  buf[21] = 7; // TTL
  buf[22] = 3; // Priority
  buf[23] = 0; // Flags

  return buf.toString("base64");
}

async function runTests() {
  console.log("==================================================");
  console.log("🧪 STARTING RESQ-MESH BACKEND SMOKE TESTS");
  console.log("==================================================\n");

  const results = [];

  async function test(name, fn) {
    try {
      await fn();
      results.push({ name, passed: true });
      console.log(`✅ [PASS] ${name}`);
    } catch (err) {
      results.push({ name, passed: false, error: err.message });
      console.error(`❌ [FAIL] ${name}:`, err.message);
      if (err.response?.data) {
        console.error("   Details:", JSON.stringify(err.response.data));
      }
    }
  }

  // 1. Health
  await test("GET /api/v1/health", async () => {
    const res = await axios.get(`${BASE_URL}/api/v1/health`);
    if (res.status !== 200 || res.data.status !== "ok") {
      throw new Error(`Unexpected response: ${JSON.stringify(res.data)}`);
    }
    console.log(`   Service: ${res.data.service} | DB: ${res.data.database.mongodb}`);
  });

  // 2. Shelters list
  await test("GET /api/v1/shelters", async () => {
    const res = await axios.get(`${BASE_URL}/api/v1/shelters`);
    if (res.status !== 200 || !Array.isArray(res.data.items) || res.data.items.length === 0) {
      throw new Error(`No shelters returned: ${JSON.stringify(res.data)}`);
    }
    console.log(`   Found ${res.data.count} shelters (source: ${res.data.source})`);
  });

  // 3. Nearby Shelters
  await test("GET /api/v1/shelters/nearby", async () => {
    const res = await axios.get(`${BASE_URL}/api/v1/shelters/nearby`, {
      params: { lat: 28.6139, lng: 77.209, radiusKm: 15 },
    });
    if (res.status !== 200 || !Array.isArray(res.data.items) || res.data.items.length === 0) {
      throw new Error(`No nearby shelters returned`);
    }
    console.log(`   Found ${res.data.count} nearby shelters. Closest: ${res.data.items[0].name}`);
  });

  // 4. Map Elevation
  await test("GET /api/v1/map/elevation", async () => {
    const res = await axios.get(`${BASE_URL}/api/v1/map/elevation`, {
      params: { lat: 28.6139, lng: 77.209 },
    });
    if (res.status !== 200 || typeof res.data.elevationM !== "number") {
      throw new Error(`Invalid elevation response: ${JSON.stringify(res.data)}`);
    }
    console.log(`   Elevation at (28.6139, 77.2090): ${res.data.elevationM}m`);
  });

  // 5. Hazard Zones
  await test("GET /api/v1/map/hazard-zones", async () => {
    const res = await axios.get(`${BASE_URL}/api/v1/map/hazard-zones`);
    if (res.status !== 200 || !Array.isArray(res.data.items)) {
      throw new Error(`Invalid hazard zones response`);
    }
    console.log(`   Found ${res.data.count} active hazard zones`);
  });

  // 6. Offline Map Pack
  await test("GET /api/v1/map/offline-pack?region=delhi-ncr", async () => {
    const res = await axios.get(`${BASE_URL}/api/v1/map/offline-pack`, {
      params: { region: "delhi-ncr" },
    });
    if (res.status !== 200 || !res.data.elevation || !res.data.shelters) {
      throw new Error(`Invalid offline pack bundle`);
    }
    console.log(`   Pack bundled: ${res.data.shelters.length} shelters, ${res.data.hazardZones.length} hazard zones, ${res.data.elevation.gridSize.rows}x${res.data.elevation.gridSize.cols} grid`);
  });

  // 7. A* Safe Routing
  await test("POST /api/v1/map/route/safe (A* pathfinding)", async () => {
    const res = await axios.post(`${BASE_URL}/api/v1/map/route/safe`, {
      origin: { lat: 28.6139, lng: 77.209 },
      destination: "nearest_shelter",
      avoidFloodZones: true,
      preferHighGround: true,
    });
    if (res.status !== 200 || !res.data.route || !res.data.route.coordinates) {
      throw new Error(`Invalid route response: ${JSON.stringify(res.data)}`);
    }
    console.log(`   Route generated to: ${res.data.destination.name}`);
    console.log(`   Distance: ${res.data.route.distanceM}m | Est time: ${res.data.route.estimatedWalkingMin} min | Elevation: ${res.data.route.minElevationM}m - ${res.data.route.maxElevationM}m`);
  });

  // 8. Citizen Registration
  await test("POST /api/v1/citizens/register", async () => {
    const res = await axios.post(`${BASE_URL}/api/v1/citizens/register`, {
      deviceId: "dev_pixel_9_001",
      name: "Rohit Sharma",
      phone: "+91-9876543210",
      lat: 28.62,
      lng: 77.21,
      triageStatus: "safe",
      preferredLanguage: "hi",
    });
    if (res.status !== 200 || !res.data.citizen) {
      throw new Error(`Failed to register citizen: ${JSON.stringify(res.data)}`);
    }
    console.log(`   Registered citizen: ${res.data.citizen.name} (device: ${res.data.citizen.deviceId})`);
  });

  // 9. Citizen Profile & Triage Update
  await test("PATCH /api/v1/citizens/:deviceId/triage", async () => {
    const res = await axios.patch(`${BASE_URL}/api/v1/citizens/dev_pixel_9_001/triage`, {
      triageStatus: "medical",
    });
    if (res.status !== 200 || res.data.triageStatus !== "medical") {
      throw new Error(`Triage update failed: ${JSON.stringify(res.data)}`);
    }
    console.log(`   Updated triage status to: ${res.data.triageStatus}`);
  });

  // 10. Citizen Get & Nearby
  await test("GET /api/v1/citizens/nearby", async () => {
    const res = await axios.get(`${BASE_URL}/api/v1/citizens/nearby`, {
      params: { lat: 28.62, lng: 77.21, radiusKm: 5 },
    });
    if (res.status !== 200 || !Array.isArray(res.data.items)) {
      throw new Error(`Nearby citizens query failed`);
    }
    console.log(`   Found ${res.data.count} citizens nearby`);
  });

  // 11. Submit SOS via API
  let createdSosId = null;
  await test("POST /api/v1/sos (App SOS submission)", async () => {
    const res = await axios.post(`${BASE_URL}/api/v1/sos`, {
      lat: 28.615,
      lng: 77.215,
      priority: 4,
      triageStatus: "trapped",
      deviceId: "dev_pixel_9_001",
    });
    if (res.status !== 201 || !res.data.id) {
      throw new Error(`SOS submission failed: ${JSON.stringify(res.data)}`);
    }
    createdSosId = res.data.id;
    console.log(`   SOS submitted: id=${createdSosId} messageId=${res.data.messageId}`);
  });

  // 12. List SOS & Nearby SOS
  await test("GET /api/v1/sos/nearby", async () => {
    const res = await axios.get(`${BASE_URL}/api/v1/sos/nearby`, {
      params: { lat: 28.615, lng: 77.215, radiusKm: 10 },
    });
    if (res.status !== 200 || res.data.items.length === 0) {
      throw new Error(`No nearby SOS returned`);
    }
    console.log(`   Found ${res.data.count} nearby SOS signals`);
  });

  // 13. SOS Heatmap
  await test("GET /api/v1/sos/heatmap", async () => {
    const res = await axios.get(`${BASE_URL}/api/v1/sos/heatmap`, {
      params: { bbox: "77.0,28.5,77.4,28.8" },
    });
    if (res.status !== 200 || typeof res.data.totalSos !== "number") {
      throw new Error(`Heatmap query failed: ${JSON.stringify(res.data)}`);
    }
    console.log(`   Heatmap total SOS: ${res.data.totalSos}, grid cells: ${res.data.cells.length}`);
  });

  // 14. Update SOS Triage
  if (createdSosId) {
    await test("PATCH /api/v1/sos/:id/triage", async () => {
      const res = await axios.patch(`${BASE_URL}/api/v1/sos/${createdSosId}/triage`, {
        triageStatus: "medical",
      });
      if (res.status !== 200 || res.data.triageStatus !== "medical") {
        throw new Error(`SOS triage update failed`);
      }
      console.log(`   SOS triage updated to: ${res.data.triageStatus}`);
    });
  }

  // 15. Mesh Packet Ingest (24-byte BLE raw packet)
  await test("POST /api/v1/mesh/ingest (24-byte BLE packet)", async () => {
    const packetB64 = createTestPacketBase64(28.635, 77.225, 9901, 8802);
    const res = await axios.post(`${BASE_URL}/api/v1/mesh/ingest`, {
      message_id: "test-pkt-001",
      packet_b64: packetB64,
    });
    if (res.status !== 200 || !res.data.accepted) {
      throw new Error(`Mesh packet ingest failed: ${JSON.stringify(res.data)}`);
    }
    console.log(`   BLE Packet decoded: msg=${res.data.decoded.messageId} lat=${res.data.decoded.lat} lon=${res.data.decoded.lon}`);
  });

  // 16. Mesh Stats
  await test("GET /api/v1/mesh/stats", async () => {
    const res = await axios.get(`${BASE_URL}/api/v1/mesh/stats`);
    if (res.status !== 200) {
      throw new Error(`Mesh stats failed`);
    }
    console.log(`   Mesh Stats: dedup engine=${res.data.dedup?.engine} tracked=${res.data.dedup?.trackedKeys}`);
  });

  console.log("\n==================================================");
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`📊 TEST SUMMARY: ${passed}/${results.length} PASSED (${failed} failed)`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log("🎉 ALL TESTS PASSED SUCCESSFULLY!");
    process.exit(0);
  }
}

// Check if server is already running, if not start it
async function main() {
  try {
    await axios.get(`${BASE_URL}/api/v1/health`, { timeout: 1000 });
    console.log("Found existing server running on", BASE_URL);
    await runTests();
  } catch {
    console.log("Starting backend server in-process for smoke test...");
    require("../app");
    // Wait 3.5s for startup
    setTimeout(async () => {
      await runTests();
    }, 3500);
  }
}

main();
