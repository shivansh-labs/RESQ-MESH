const mongoose = require("mongoose");
const { Schema } = mongoose;

const SosPacketSchema = new Schema(
  {
    messageId: { type: Number, required: true },
    sourceNodeId: { type: Number, required: true },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    timestamp: { type: Date },
    ttl: { type: Number },
    priority: { type: Number, min: 1, max: 5, default: 3 },
    flags: { type: Number, default: 0 },
    packetBase64: { type: String },
    triageStatus: {
      type: String,
      enum: ["pending", "medical", "trapped", "safe"],
      default: "pending",
    },
    copies: { type: Number, default: 1 },
    minTtl: { type: Number },
    receivedVia: {
      type: String,
      enum: ["ble", "lora", "gateway", "api"],
      default: "gateway",
    },
    gatewayDeviceId: { type: String },
  },
  { timestamps: true }
);

// Geospatial index for nearby queries
SosPacketSchema.index({ location: "2dsphere" });

// Composite unique index for deduplication — (sourceNodeId, messageId) pair
SosPacketSchema.index({ messageId: 1, sourceNodeId: 1 }, { unique: true });

// Quick lookups by triage status
SosPacketSchema.index({ triageStatus: 1 });

// Time-based queries
SosPacketSchema.index({ createdAt: -1 });

module.exports = mongoose.model("SosPacket", SosPacketSchema);
