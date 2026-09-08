/**
 * Mesh controller — ingest packets from the BLE gateway.
 */

const { ingestPacket, getMemoryGatewayPackets } = require("../services/gatewaySync.service");
const { getStats } = require("../services/dedup.service");
const SosPacket = require("../models/SosPacket");
const { isMongoConnected } = require("../config/db");

// POST /api/v1/mesh/ingest — single packet ingestion
async function ingest(req, res, next) {
  try {
    const { message_id, packet_b64 } = req.body;

    if (!message_id || !packet_b64) {
      return res
        .status(400)
        .json({ error: "message_id and packet_b64 are required" });
    }

    const result = await ingestPacket(message_id, packet_b64);
    res.json(result);
  } catch (err) {
    if (err.message.includes("invalid") || err.message.includes("Packet must")) {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
}

// POST /api/v1/mesh/ingest/batch — batch ingestion (gateway queue flush)
async function ingestBatch(req, res, next) {
  try {
    const { packets } = req.body;

    if (!Array.isArray(packets)) {
      return res.status(400).json({ error: "packets must be an array" });
    }

    const results = [];
    for (const pkt of packets) {
      try {
        const result = await ingestPacket(pkt.message_id, pkt.packet_b64);
        results.push(result);
      } catch (err) {
        results.push({
          accepted: false,
          message_id: pkt.message_id,
          error: err.message,
        });
      }
    }

    res.json({
      total: packets.length,
      accepted: results.filter((r) => r.accepted).length,
      duplicates: results.filter((r) => r.duplicate).length,
      errors: results.filter((r) => !r.accepted).length,
      results,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/mesh/stats
async function stats(req, res, next) {
  try {
    const dedupStats = await getStats();
    let totalPackets = 0;
    let uniqueSos = 0;
    let triageBreakdown = { pending: 0, safe: 0, trapped: 0, medical: 0 };

    if (isMongoConnected()) {
      try {
        totalPackets = await SosPacket.countDocuments();
        uniqueSos = await SosPacket.countDocuments({ copies: 1 });
        const triageCounts = await SosPacket.aggregate([
          { $group: { _id: "$triageStatus", count: { $sum: 1 } } },
        ]);
        triageBreakdown = triageCounts.reduce((acc, t) => {
          acc[t._id] = t.count;
          return acc;
        }, triageBreakdown);
      } catch {
        // ignore
      }
    } else {
      const memoryPackets = getMemoryGatewayPackets();
      totalPackets = memoryPackets.size;
      uniqueSos = totalPackets;
      triageBreakdown.pending = totalPackets;
    }

    res.json({
      totalPackets,
      uniqueSos,
      duplicates: Math.max(0, totalPackets - uniqueSos),
      dedup: dedupStats,
      triageBreakdown,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { ingest, ingestBatch, stats };
