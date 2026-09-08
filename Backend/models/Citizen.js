const mongoose = require("mongoose");
const { Schema } = mongoose;

const CitizenSchema = new Schema(
  {
    deviceId: { type: String, unique: true, required: true },
    name: { type: String },
    phone: { type: String },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number] }, // [lng, lat]
    },
    triageStatus: {
      type: String,
      enum: ["safe", "trapped", "medical", "unknown"],
      default: "unknown",
    },
    preferredLanguage: { type: String, default: "en" },
    lastSeen: { type: Date, default: Date.now },
    isOnline: { type: Boolean, default: false },
  },
  { timestamps: true }
);

CitizenSchema.index({ location: "2dsphere" });
CitizenSchema.index({ triageStatus: 1 });

module.exports = mongoose.model("Citizen", CitizenSchema);
