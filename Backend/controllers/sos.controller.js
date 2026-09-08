/**
 * SOS controller — submit, query, and manage SOS signals.
 * Includes MongoDB 2dsphere indexing and resilient in-memory fallback.
 */

const { v4: uuidv4 } = require("uuid");
const SosPacket = require("../models/SosPacket");
const { toGeoJsonPoint, parseBbox, bboxToPolygon, haversineKm } = require("../utils/geoUtils");
const { isDuplicate } = require("../services/dedup.service");
const { isMongoConnected } = require("../config/db");

// In-memory store fallback when MongoDB is in demo/offline mode
const memorySos = new Map();

// POST /api/v1/sos — submit SOS from app (when internet available)
async function submitSos(req, res, next) {
  try {
    const { lat, lng, priority = 3, triageStatus = "pending", deviceId } = req.body;

    if (!lat || !lng) {
      return res.status(400).json({ error: "lat and lng are required" });
    }

    // Generate a pseudo message/node ID for API-submitted SOS
    const messageId = Date.now() % 0xffffffff;
    const sourceNodeId = deviceId
      ? parseInt(deviceId.replace(/\D/g, "").slice(0, 8), 10) || Math.floor(Math.random() * 0xffffffff)
      : Math.floor(Math.random() * 0xffffffff);

    const dup = await isDuplicate(sourceNodeId, messageId);
    if (dup) {
      return res.json({ accepted: true, duplicate: true });
    }

    const sosDoc = {
      messageId,
      sourceNodeId,
      location: toGeoJsonPoint(lat, lng),
      timestamp: new Date(),
      ttl: 7,
      priority,
      triageStatus,
      receivedVia: "api",
      copies: 1,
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
      // Memory fallback if MongoDB is not connected
      sosId = uuidv4();
      sosDoc._id = sosId;
      memorySos.set(String(sosId), sosDoc);
    }

    // Emit via Socket.io if available
    const io = req.app.get("io");
    if (io) {
      io.emit("sos:new", {
        id: sosId,
        messageId: sosDoc.messageId,
        location: { lat: Number(lat), lng: Number(lng) },
        priority,
        triageStatus,
        createdAt: sosDoc.createdAt,
      });
    }

    res.status(201).json({
      accepted: true,
      duplicate: false,
      id: sosId,
      messageId: sosDoc.messageId,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/sos — list recent SOS signals
async function listSos(req, res, next) {
  try {
    const { limit = 50, triageStatus } = req.query;
    const filter = {};
    if (triageStatus) filter.triageStatus = triageStatus;

    let packets = [];
    if (isMongoConnected()) {
      try {
        packets = await SosPacket.find(filter)
          .sort({ createdAt: -1 })
          .limit(Math.min(Number(limit), 200))
          .lean();
      } catch {
        // ignore
      }
    }

    if (packets.length === 0) {
      packets = Array.from(memorySos.values());
      if (triageStatus) {
        packets = packets.filter((p) => p.triageStatus === triageStatus);
      }
      packets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      packets = packets.slice(0, Math.min(Number(limit), 200));
    }

    res.json({
      count: packets.length,
      items: packets.map(formatSos),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/sos/nearby?lat=&lng=&radiusKm=
async function nearbySos(req, res, next) {
  try {
    const { lat, lng, radiusKm = 10 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: "lat and lng are required" });
    }

    const cLat = Number(lat);
    const cLng = Number(lng);
    const rad = Number(radiusKm);

    let packets = [];
    if (isMongoConnected()) {
      try {
        packets = await SosPacket.find({
          location: {
            $near: {
              $geometry: {
                type: "Point",
                coordinates: [cLng, cLat],
              },
              $maxDistance: rad * 1000,
            },
          },
        })
          .limit(100)
          .lean();
      } catch {
        // ignore
      }
    }

    if (packets.length === 0) {
      packets = Array.from(memorySos.values()).filter((p) => {
        if (!p.location?.coordinates) return false;
        const [pLng, pLat] = p.location.coordinates;
        return haversineKm(cLat, cLng, pLat, pLng) <= rad;
      });
    }

    res.json({
      count: packets.length,
      center: { lat: cLat, lng: cLng },
      radiusKm: rad,
      items: packets.map(formatSos),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/sos/heatmap?bbox=minLng,minLat,maxLng,maxLat
async function heatmapSos(req, res, next) {
  try {
    const { bbox } = req.query;
    if (!bbox) {
      return res
        .status(400)
        .json({ error: "bbox is required (minLng,minLat,maxLng,maxLat)" });
    }

    const parsed = parseBbox(bbox);
    if (!parsed) {
      return res.status(400).json({ error: "Invalid bbox format" });
    }

    let packets = [];
    if (isMongoConnected()) {
      try {
        const polygon = bboxToPolygon(
          parsed.minLat,
          parsed.maxLat,
          parsed.minLng,
          parsed.maxLng
        );
        packets = await SosPacket.find({
          location: { $geoWithin: { $geometry: polygon } },
        }).lean();
      } catch {
        // ignore
      }
    }

    if (packets.length === 0) {
      packets = Array.from(memorySos.values()).filter((p) => {
        if (!p.location?.coordinates) return false;
        const [pLng, pLat] = p.location.coordinates;
        return (
          pLat >= parsed.minLat &&
          pLat <= parsed.maxLat &&
          pLng >= parsed.minLng &&
          pLng <= parsed.maxLng
        );
      });
    }

    // Group by grid cells for heatmap
    const cellSize = 0.005; // ~500m grid cells
    const cells = {};

    for (const pkt of packets) {
      const [pLng, pLat] = pkt.location.coordinates;
      const cellKey = `${Math.floor(pLat / cellSize)},${Math.floor(pLng / cellSize)}`;
      if (!cells[cellKey]) {
        cells[cellKey] = {
          lat: Math.floor(pLat / cellSize) * cellSize + cellSize / 2,
          lng: Math.floor(pLng / cellSize) * cellSize + cellSize / 2,
          count: 0,
          priorities: [],
        };
      }
      cells[cellKey].count++;
      cells[cellKey].priorities.push(pkt.priority);
    }

    res.json({
      totalSos: packets.length,
      cells: Object.values(cells),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/sos/:id
async function getSos(req, res, next) {
  try {
    let sos = null;
    if (isMongoConnected()) {
      try {
        sos = await SosPacket.findById(req.params.id).lean();
      } catch {
        // ignore
      }
    }

    if (!sos) {
      sos = memorySos.get(String(req.params.id));
    }

    if (!sos) {
      return res.status(404).json({ error: "SOS not found" });
    }
    res.json(formatSos(sos));
  } catch (err) {
    next(err);
  }
}

// PATCH /api/v1/sos/:id/triage
async function updateTriage(req, res, next) {
  try {
    const { triageStatus } = req.body;
    if (!["pending", "medical", "trapped", "safe"].includes(triageStatus)) {
      return res.status(400).json({
        error: "triageStatus must be one of: pending, medical, trapped, safe",
      });
    }

    let sos = null;
    if (isMongoConnected()) {
      try {
        sos = await SosPacket.findByIdAndUpdate(
          req.params.id,
          { triageStatus },
          { new: true }
        ).lean();
      } catch {
        // ignore
      }
    }

    if (!sos) {
      const mem = memorySos.get(String(req.params.id));
      if (mem) {
        mem.triageStatus = triageStatus;
        sos = mem;
      }
    }

    if (!sos) {
      return res.status(404).json({ error: "SOS not found" });
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("sos:triage-update", {
        id: sos._id,
        triageStatus,
      });
    }

    res.json(formatSos(sos));
  } catch (err) {
    next(err);
  }
}

function formatSos(pkt) {
  return {
    id: pkt._id,
    messageId: pkt.messageId,
    sourceNodeId: pkt.sourceNodeId,
    location: {
      lat: pkt.location.coordinates[1],
      lng: pkt.location.coordinates[0],
    },
    timestamp: pkt.timestamp,
    ttl: pkt.ttl,
    priority: pkt.priority,
    triageStatus: pkt.triageStatus,
    copies: pkt.copies || 1,
    minTtl: pkt.minTtl,
    receivedVia: pkt.receivedVia,
    createdAt: pkt.createdAt,
  };
}

module.exports = { submitSos, listSos, nearbySos, heatmapSos, getSos, updateTriage };
