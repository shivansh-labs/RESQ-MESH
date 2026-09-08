/**
 * Seed a demo elevation grid for Delhi NCR.
 * 50x50 grid (~5km x 5km) with realistic elevation values (210-260m).
 * Run: node seeds/elevation.seed.js
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
const ElevationTile = require("../models/ElevationTile");
const { DEMO_REGION } = require("../config/constants");

function generateElevationGrid(rows, cols) {
  const grid = [];

  for (let r = 0; r < rows; r++) {
    grid[r] = [];
    for (let c = 0; c < cols; c++) {
      // Base elevation ~220m for Delhi
      let elev = 220;

      // Ridge area (higher in western Delhi) — the Delhi Ridge runs NW-SE
      const ridgeFactor = Math.max(0, 1 - Math.abs(c / cols - 0.3) * 3);
      elev += ridgeFactor * 30;

      // Yamuna floodplain (low in eastern side, cols 35-50)
      if (c > 35) {
        elev -= (c - 35) * 2;
        // Especially low near the river
        if (c > 42) elev -= 5;
      }

      // Slight north-south variation
      elev += Math.sin((r / rows) * Math.PI) * 5;

      // Add some realistic noise
      elev += (Math.sin(r * 0.5) * Math.cos(c * 0.7) + Math.sin(r * 1.3 + c * 0.4)) * 3;

      grid[r][c] = Math.round(Math.max(195, Math.min(260, elev)));
    }
  }

  return grid;
}

async function seed() {
  const uri = process.env.MONGO_URI || "mongodb://localhost:27017/RESQ-MESH";
  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  const rows = 50;
  const cols = 50;
  const bounds = DEMO_REGION.bbox;

  await ElevationTile.deleteMany({});
  console.log("Cleared existing elevation tiles");

  const grid = generateElevationGrid(rows, cols);

  const tile = new ElevationTile({
    tileKey: "delhi-ncr/0/0/0",
    bounds: {
      type: "Polygon",
      coordinates: [
        [
          [bounds.minLng, bounds.minLat],
          [bounds.maxLng, bounds.minLat],
          [bounds.maxLng, bounds.maxLat],
          [bounds.minLng, bounds.maxLat],
          [bounds.minLng, bounds.minLat],
        ],
      ],
    },
    gridSize: { rows, cols },
    elevationGrid: grid,
    resolution: 100, // ~100m per cell
    source: "demo",
  });

  await tile.save();
  console.log(`✅ Seeded elevation grid: ${rows}x${cols} cells`);
  console.log(
    `   Elevation range: ${Math.min(...grid.flat())}m - ${Math.max(...grid.flat())}m`
  );

  await mongoose.disconnect();
  console.log("Done");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
