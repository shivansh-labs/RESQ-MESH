/**
 * Seed demo shelters for Delhi NCR region.
 * Run: node seeds/shelters.seed.js
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
const Shelter = require("../models/Shelter");

const SHELTERS = [
  {
    name: "Rajiv Gandhi Stadium Relief Camp",
    location: { type: "Point", coordinates: [77.2167, 28.6328] },
    elevationM: 245,
    capacity: 500,
    type: "community_hall",
    amenities: ["water", "medical", "food", "power"],
    address: "Bawana Road, Delhi",
  },
  {
    name: "DDA Community Centre Sector 22",
    location: { type: "Point", coordinates: [77.0688, 28.5774] },
    elevationM: 238,
    capacity: 300,
    type: "community_hall",
    amenities: ["water", "food", "power"],
    address: "Sector 22, Dwarka, New Delhi",
  },
  {
    name: "Government School Flood Shelter",
    location: { type: "Point", coordinates: [77.2295, 28.6692] },
    elevationM: 252,
    capacity: 400,
    type: "school",
    amenities: ["water", "food"],
    address: "Civil Lines, Delhi",
  },
  {
    name: "Safdarjung Hospital Emergency Wing",
    location: { type: "Point", coordinates: [77.2066, 28.5685] },
    elevationM: 230,
    capacity: 200,
    type: "hospital",
    amenities: ["water", "medical", "food", "power"],
    address: "Ring Road, New Delhi",
  },
  {
    name: "Akshardham Temple Complex Shelter",
    location: { type: "Point", coordinates: [77.2773, 28.6127] },
    elevationM: 248,
    capacity: 1000,
    type: "temple",
    amenities: ["water", "food", "power"],
    address: "NH 24, New Delhi",
  },
  {
    name: "Pragati Maidan Convention Centre",
    location: { type: "Point", coordinates: [77.2478, 28.6187] },
    elevationM: 235,
    capacity: 2000,
    type: "community_hall",
    amenities: ["water", "food", "power", "medical"],
    address: "Mathura Road, New Delhi",
  },
  {
    name: "JLN Stadium Emergency Shelter",
    location: { type: "Point", coordinates: [77.2372, 28.5818] },
    elevationM: 228,
    capacity: 3000,
    type: "community_hall",
    amenities: ["water", "food", "power"],
    address: "Lodhi Road, New Delhi",
  },
  {
    name: "SDMC Community Hall Najafgarh",
    location: { type: "Point", coordinates: [77.0700, 28.6100] },
    elevationM: 225,
    capacity: 250,
    type: "community_hall",
    amenities: ["water", "food"],
    address: "Najafgarh, Delhi",
  },
  {
    name: "GTB Hospital Relief Camp",
    location: { type: "Point", coordinates: [77.3103, 28.6814] },
    elevationM: 240,
    capacity: 350,
    type: "hospital",
    amenities: ["water", "medical", "food", "power"],
    address: "University Enclave, Delhi",
  },
  {
    name: "DDA Sports Complex Saket",
    location: { type: "Point", coordinates: [77.2167, 28.5244] },
    elevationM: 232,
    capacity: 600,
    type: "community_hall",
    amenities: ["water", "food", "power"],
    address: "Saket, New Delhi",
  },
  {
    name: "Gurudwara Bangla Sahib Shelter",
    location: { type: "Point", coordinates: [77.2090, 28.6262] },
    elevationM: 234,
    capacity: 800,
    type: "temple",
    amenities: ["water", "food"],
    address: "Connaught Place, New Delhi",
  },
  {
    name: "NSIT College Emergency Shelter",
    location: { type: "Point", coordinates: [77.0393, 28.6089] },
    elevationM: 229,
    capacity: 500,
    type: "school",
    amenities: ["water", "power"],
    address: "Sector 3, Dwarka, New Delhi",
  },
  {
    name: "Yamuna Vihar Community Centre",
    location: { type: "Point", coordinates: [77.2711, 28.6999] },
    elevationM: 255,
    capacity: 300,
    type: "community_hall",
    amenities: ["water", "food"],
    address: "Yamuna Vihar, Delhi",
  },
  {
    name: "India Gate Lawns Emergency Camp",
    location: { type: "Point", coordinates: [77.2295, 28.6129] },
    elevationM: 233,
    capacity: 5000,
    type: "other",
    amenities: ["water"],
    address: "India Gate, New Delhi",
  },
  {
    name: "Rohini Sports Complex Shelter",
    location: { type: "Point", coordinates: [77.1025, 28.7320] },
    elevationM: 242,
    capacity: 400,
    type: "community_hall",
    amenities: ["water", "food", "power"],
    address: "Sector 11, Rohini, Delhi",
  },
];

async function seed() {
  const uri = process.env.MONGO_URI || "mongodb://localhost:27017/RESQ-MESH";
  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  await Shelter.deleteMany({});
  console.log("Cleared existing shelters");

  const result = await Shelter.insertMany(SHELTERS);
  console.log(`✅ Seeded ${result.length} shelters for Delhi NCR`);

  await mongoose.disconnect();
  console.log("Done");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
