/**
 * Polls the Python BLE gateway at :8000 for new SOS packets
 * and persists them to MongoDB (with in-memory fallback).
 */

const axios = require("axios");
const { v4: uuidv4 } = require("uuid");
const SosPacket = require("../models/SosPacket");
const { isDuplicate } = require("./dedup.service");
const { toGeoJsonPoint } = require("../utils/geoUtils");
const { decodeSosPacket } = require("../utils/sosDecoder");
const { isMongoConnected } = require("../config/db");

const GATEWAY_URL = process.env.BLE_GATEWAY_URL || "http://localhost:8000";
let lastKnownCount = 0;
let io = null;

// In-memory packet storage when MongoDB is not connected
const memoryGatewayPackets = new Map();

/**
 * Set the Socket.io instance for real-time push.
 */
function setIo(socketIo) {
  io = socketIo;
}

function getMemoryGatewayPackets() {
  return memoryGatewayPackets;
}

/**
 * Poll the gateway for new SOS packets and persist to MongoDB.
 */
async function syncFromGateway() {
  try {
    const { data } = await axios.get(`${GATEWAY_URL}/api/v1/sos`, {
      params: { limit: 50 },
      timeout: 5000,
    });

    if (!data || !data.items) return;

    // Only process if count changed
    if (data.count === lastKnownCount) return;
    lastKnownCount = data.count;

    for (const item of data.items) {
      try {
        await persistSosFromGateway(item);
      } catch (err) {
        // Duplicate key errors are expected — the gateway tracks copies
        if (err.code !== 11000) {
          console.error("Gateway sync error for", item.message_id, err.message);
        }
      }
    }
  } catch (err) {
    // Gateway offline is normal — phones may not have flushed yet
    if (err.code !== "ECONNREFUSED") {
      console.warn("Gateway sync failed:", err.message);
    }
  }
}

/**
 * Persist a single decoded SOS from the gateway response.
 */
async function persistSosFromGateway(item) {
  const messageId = item.message_id_field || item.messageId;
  const sourceNodeId = item.source_node_id || item.sourceNodeId;

  if (!messageId || !sourceNodeId) return;

  // Check Redis/memory dedup
  const dup = await isDuplicate(sourceNodeId, messageId);

  if (dup) {
    if (isMongoConnected()) {
      await SosPacket.updateOne(
        { messageId, sourceNodeId },
        {
          $inc: { copies: 1 },
          $min: { minTtl: item.ttl },
        }
      );
    }
    return;
  }

  const sosDoc = {
    messageId,
    sourceNodeId,
    location: toGeoJsonPoint(item.lat, item.lon),
    timestamp: item.timestamp ? new Date(item.timestamp * 1000) : new Date(),
    ttl: item.ttl,
    priority: item.priority || 3,
    flags: item.flags || 0,
    packetBase64: item.packet_b64 || null,
    minTtl: item.min_ttl || item.ttl,
    copies: item.copies || 1,
    receivedVia: "gateway",
    createdAt: new Date(),
  };

  let sosId = null;
  if (isMongoConnected()) {
    try {
      const sos = new SosPacket(sosDoc);
      await sos.save();
      sosId = sos._id;
    } catch {
      // ignore
    }
  }

  if (!sosId) {
    sosId = uuidv4();
    sosDoc._id = sosId;
    memoryGatewayPackets.set(`${sourceNodeId}:${messageId}`, sosDoc);
  }

  // Push to connected clients via Socket.io
  if (io) {
    io.emit("sos:new", {
      id: sosId,
      messageId: sosDoc.messageId,
      sourceNodeId: sosDoc.sourceNodeId,
      location: { lat: item.lat, lng: item.lon },
      priority: sosDoc.priority,
      ttl: sosDoc.ttl,
      triageStatus: "pending",
      createdAt: sosDoc.createdAt,
    });
  }

  console.log(
    `📡 New SOS persisted: msg=${messageId} node=${sourceNodeId} ` +
      `lat=${item.lat} lon=${item.lon} ttl=${item.ttl}`
  );
}

/**
 * Directly ingest a packet from the /mesh/ingest endpoint.
 */
async function ingestPacket(messageIdStr, packetBase64) {
  const decoded = decodeSosPacket(packetBase64);

  const dup = await isDuplicate(decoded.sourceNodeId, decoded.messageId);

  if (dup) {
    if (isMongoConnected()) {
      await SosPacket.updateOne(
        { messageId: decoded.messageId, sourceNodeId: decoded.sourceNodeId },
        { $inc: { copies: 1 }, $min: { minTtl: decoded.ttl } }
      );
    }
    return { accepted: true, duplicate: true, messageId: messageIdStr, decoded };
  }

  const sosDoc = {
    messageId: decoded.messageId,
    sourceNodeId: decoded.sourceNodeId,
    location: toGeoJsonPoint(decoded.lat, decoded.lon),
    timestamp: decoded.timestamp ? new Date(decoded.timestamp * 1000) : new Date(),
    ttl: decoded.ttl,
    priority: decoded.priority,
    flags: decoded.flags,
    packetBase64,
    minTtl: decoded.ttl,
    copies: 1,
    triageStatus: "pending",
    receivedVia: "gateway",
    createdAt: new Date(),
  };

  let sosId = null;
  if (isMongoConnected()) {
    try {
      const sos = new SosPacket(sosDoc);
      await sos.save();
      sosId = sos._id;
    } catch {
      // ignore
    }
  }

  if (!sosId) {
    sosId = uuidv4();
    sosDoc._id = sosId;
    memoryGatewayPackets.set(`${decoded.sourceNodeId}:${decoded.messageId}`, sosDoc);
  }

  if (io) {
    io.emit("sos:new", {
      id: sosId,
      messageId: decoded.messageId,
      sourceNodeId: decoded.sourceNodeId,
      location: { lat: decoded.lat, lng: decoded.lon },
      priority: decoded.priority,
      ttl: decoded.ttl,
      triageStatus: "pending",
      createdAt: sosDoc.createdAt,
    });
  }

  return { accepted: true, duplicate: false, messageId: messageIdStr, decoded, id: sosId };
}

module.exports = {
  syncFromGateway,
  ingestPacket,
  setIo,
  getMemoryGatewayPackets,
};
