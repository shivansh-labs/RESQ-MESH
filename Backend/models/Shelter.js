const mongoose = require("mongoose");
const { Schema } = mongoose;

const ShelterSchema = new Schema(
  {
    name: { type: String, required: true },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    elevationM: { type: Number },
    capacity: { type: Number },
    currentOccupancy: { type: Number, default: 0 },
    type: {
      type: String,
      enum: ["school", "temple", "community_hall", "hospital", "government", "other"],
      default: "other",
    },
    amenities: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    contact: { type: String },
    address: { type: String },
  },
  { timestamps: true }
);

ShelterSchema.index({ location: "2dsphere" });
ShelterSchema.index({ isActive: 1 });

module.exports = mongoose.model("Shelter", ShelterSchema);
