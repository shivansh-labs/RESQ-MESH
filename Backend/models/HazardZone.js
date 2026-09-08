const mongoose = require("mongoose");
const { Schema } = mongoose;

const HazardZoneSchema = new Schema(
  {
    name: { type: String },
    hazardType: {
      type: String,
      enum: ["flood_plain", "low_elevation", "storm_surge", "landslide"],
      required: true,
    },
    geometry: {
      type: { type: String, enum: ["Polygon", "MultiPolygon"], required: true },
      coordinates: { type: Array, required: true },
    },
    riskLevel: {
      type: String,
      enum: ["low", "moderate", "high", "critical"],
      default: "moderate",
    },
    minElevationM: { type: Number },
    maxElevationM: { type: Number },
    isActive: { type: Boolean, default: true },
    source: { type: String, default: "demo" },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

HazardZoneSchema.index({ geometry: "2dsphere" });
HazardZoneSchema.index({ isActive: 1, hazardType: 1 });

module.exports = mongoose.model("HazardZone", HazardZoneSchema);
