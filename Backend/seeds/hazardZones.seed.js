/**
 * Seed demo hazard zones for Delhi NCR — flood-prone areas along the Yamuna.
 * Run: node seeds/hazardZones.seed.js
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
const HazardZone = require("../models/HazardZone");

const HAZARD_ZONES = [
  {
    name: "Yamuna Floodplain - ITO to Wazirabad",
    hazardType: "flood_plain",
    riskLevel: "critical",
    minElevationM: 198,
    maxElevationM: 210,
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [77.2350, 28.6400],
          [77.2550, 28.6400],
          [77.2600, 28.6700],
          [77.2500, 28.7000],
          [77.2350, 28.7000],
          [77.2300, 28.6700],
          [77.2350, 28.6400],
        ],
      ],
    },
  },
  {
    name: "Yamuna Floodplain - Okhla to ITO",
    hazardType: "flood_plain",
    riskLevel: "high",
    minElevationM: 200,
    maxElevationM: 212,
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [77.2400, 28.5500],
          [77.2700, 28.5500],
          [77.2650, 28.5900],
          [77.2500, 28.6200],
          [77.2350, 28.6200],
          [77.2300, 28.5900],
          [77.2400, 28.5500],
        ],
      ],
    },
  },
  {
    name: "Najafgarh Drain Low-Lying Area",
    hazardType: "low_elevation",
    riskLevel: "high",
    minElevationM: 205,
    maxElevationM: 215,
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [77.0500, 28.5800],
          [77.0900, 28.5800],
          [77.0900, 28.6200],
          [77.0500, 28.6200],
          [77.0500, 28.5800],
        ],
      ],
    },
  },
  {
    name: "Burari Low Ground",
    hazardType: "low_elevation",
    riskLevel: "moderate",
    minElevationM: 208,
    maxElevationM: 218,
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [77.1800, 28.7200],
          [77.2100, 28.7200],
          [77.2100, 28.7500],
          [77.1800, 28.7500],
          [77.1800, 28.7200],
        ],
      ],
    },
  },
  {
    name: "Okhla Barrage Flood Zone",
    hazardType: "flood_plain",
    riskLevel: "critical",
    minElevationM: 195,
    maxElevationM: 208,
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [77.2700, 28.5200],
          [77.3000, 28.5200],
          [77.3000, 28.5500],
          [77.2700, 28.5500],
          [77.2700, 28.5200],
        ],
      ],
    },
  },
];

async function seed() {
  const uri = process.env.MONGO_URI || "mongodb://localhost:27017/RESQ-MESH";
  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  await HazardZone.deleteMany({});
  console.log("Cleared existing hazard zones");

  const result = await HazardZone.insertMany(HAZARD_ZONES);
  console.log(`✅ Seeded ${result.length} hazard zones for Delhi NCR`);

  await mongoose.disconnect();
  console.log("Done");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
