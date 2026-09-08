const mongoose = require("mongoose");
const { Schema } = mongoose;

const ElevationTileSchema = new Schema({
  tileKey: { type: String, unique: true, required: true },
  bounds: {
    type: { type: String, enum: ["Polygon"], default: "Polygon" },
    coordinates: { type: [[[Number]]], required: true },
  },
  gridSize: {
    rows: { type: Number, required: true },
    cols: { type: Number, required: true },
  },
  // 2D array of elevation values in meters above sea level
  elevationGrid: { type: [[Number]], required: true },
  resolution: { type: Number, required: true }, // meters per cell
  source: { type: String, default: "demo" },
  fetchedAt: { type: Date, default: Date.now },
});

ElevationTileSchema.index({ bounds: "2dsphere" });

module.exports = mongoose.model("ElevationTile", ElevationTileSchema);
