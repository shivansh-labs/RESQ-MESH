/**
 * Citizen controller — device registration, location tracking,
 * triage reporting, and nearby citizen queries for the mobile app.
 */

const Citizen = require("../models/Citizen");
const { toGeoJsonPoint, haversineKm } = require("../utils/geoUtils");
const { isMongoConnected } = require("../config/db");

// In-memory store fallback if MongoDB is in demo/fallback mode
const memoryCitizens = new Map();

// POST /api/v1/citizens/register — register or update device profile
async function registerOrUpdate(req, res, next) {
  try {
    const {
      deviceId,
      name,
      phone,
      lat,
      lng,
      triageStatus = "unknown",
      preferredLanguage = "en",
    } = req.body;

    if (!deviceId) {
      return res.status(400).json({ error: "deviceId is required" });
    }

    const updateDoc = {
      deviceId,
      name,
      phone,
      triageStatus,
      preferredLanguage,
      lastSeen: new Date(),
      isOnline: true,
    };

    if (lat !== undefined && lng !== undefined) {
      updateDoc.location = toGeoJsonPoint(lat, lng);
    }

    let citizen = null;
    if (isMongoConnected()) {
      try {
        citizen = await Citizen.findOneAndUpdate(
          { deviceId },
          { $set: updateDoc },
          { new: true, upsert: true }
        ).lean();
      } catch {
        // ignore
      }
    }

    if (!citizen) {
      // Memory fallback if DB is not connected
      updateDoc._id = deviceId;
      updateDoc.createdAt = memoryCitizens.get(deviceId)?.createdAt || new Date();
      updateDoc.updatedAt = new Date();
      memoryCitizens.set(deviceId, updateDoc);
      citizen = updateDoc;
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("citizen:update", {
        deviceId,
        triageStatus,
        location: lat && lng ? { lat: Number(lat), lng: Number(lng) } : null,
        lastSeen: updateDoc.lastSeen,
      });
    }

    res.status(200).json({
      success: true,
      citizen: formatCitizen(citizen),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/citizens/:deviceId — get citizen profile
async function getProfile(req, res, next) {
  try {
    const { deviceId } = req.params;
    let citizen = null;

    if (isMongoConnected()) {
      try {
        citizen = await Citizen.findOne({ deviceId }).lean();
      } catch {
        // ignore
      }
    }

    if (!citizen) {
      citizen = memoryCitizens.get(deviceId);
    }

    if (!citizen) {
      return res.status(404).json({ error: "Citizen profile not found" });
    }

    res.json(formatCitizen(citizen));
  } catch (err) {
    next(err);
  }
}

// PATCH /api/v1/citizens/:deviceId/location — update GPS position
async function updateLocation(req, res, next) {
  try {
    const { deviceId } = req.params;
    const { lat, lng } = req.body;

    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ error: "lat and lng are required" });
    }

    const location = toGeoJsonPoint(lat, lng);
    const lastSeen = new Date();

    let citizen = null;
    if (isMongoConnected()) {
      try {
        citizen = await Citizen.findOneAndUpdate(
          { deviceId },
          { $set: { location, lastSeen, isOnline: true } },
          { new: true }
        ).lean();
      } catch {
        // ignore
      }
    }

    if (!citizen) {
      const existing = memoryCitizens.get(deviceId);
      if (existing) {
        existing.location = location;
        existing.lastSeen = lastSeen;
        existing.isOnline = true;
        citizen = existing;
      }
    }

    if (!citizen) {
      return res.status(404).json({ error: "Citizen not found" });
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("citizen:location", {
        deviceId,
        location: { lat: Number(lat), lng: Number(lng) },
        lastSeen,
      });
    }

    res.json(formatCitizen(citizen));
  } catch (err) {
    next(err);
  }
}

// PATCH /api/v1/citizens/:deviceId/triage — update triage status
async function updateTriage(req, res, next) {
  try {
    const { deviceId } = req.params;
    const { triageStatus } = req.body;

    const validStatuses = ["safe", "trapped", "medical", "unknown"];
    if (!validStatuses.includes(triageStatus)) {
      return res.status(400).json({
        error: `triageStatus must be one of: ${validStatuses.join(", ")}`,
      });
    }

    let citizen = null;
    if (isMongoConnected()) {
      try {
        citizen = await Citizen.findOneAndUpdate(
          { deviceId },
          { $set: { triageStatus, lastSeen: new Date() } },
          { new: true }
        ).lean();
      } catch {
        // ignore
      }
    }

    if (!citizen) {
      const existing = memoryCitizens.get(deviceId);
      if (existing) {
        existing.triageStatus = triageStatus;
        existing.lastSeen = new Date();
        citizen = existing;
      }
    }

    if (!citizen) {
      return res.status(404).json({ error: "Citizen not found" });
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("citizen:triage-update", {
        deviceId,
        triageStatus,
        updatedAt: new Date(),
      });
    }

    res.json(formatCitizen(citizen));
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/citizens/nearby?lat=&lng=&radiusKm=
async function getNearby(req, res, next) {
  try {
    const { lat, lng, radiusKm = 5 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: "lat and lng are required" });
    }

    let citizens = [];
    if (isMongoConnected()) {
      try {
        citizens = await Citizen.find({
          location: {
            $near: {
              $geometry: {
                type: "Point",
                coordinates: [Number(lng), Number(lat)],
              },
              $maxDistance: Number(radiusKm) * 1000,
            },
          },
        })
          .limit(50)
          .lean();
      } catch {
        // ignore
      }
    }

    if (citizens.length === 0) {
      // Memory fallback calculation
      const cLat = Number(lat);
      const cLng = Number(lng);
      const rad = Number(radiusKm);

      citizens = Array.from(memoryCitizens.values()).filter((c) => {
        if (!c.location?.coordinates) return false;
        const [pLng, pLat] = c.location.coordinates;
        return haversineKm(cLat, cLng, pLat, pLng) <= rad;
      });
    }

    res.json({
      count: citizens.length,
      center: { lat: Number(lat), lng: Number(lng) },
      radiusKm: Number(radiusKm),
      items: citizens.map(formatCitizen),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/citizens — list citizens
async function listCitizens(req, res, next) {
  try {
    const { triageStatus, limit = 50 } = req.query;
    const filter = {};
    if (triageStatus) filter.triageStatus = triageStatus;

    let citizens = [];
    if (isMongoConnected()) {
      try {
        citizens = await Citizen.find(filter)
          .sort({ lastSeen: -1 })
          .limit(Math.min(Number(limit), 100))
          .lean();
      } catch {
        // ignore
      }
    }

    if (citizens.length === 0) {
      citizens = Array.from(memoryCitizens.values());
      if (triageStatus) {
        citizens = citizens.filter((c) => c.triageStatus === triageStatus);
      }
    }

    res.json({
      count: citizens.length,
      items: citizens.map(formatCitizen),
    });
  } catch (err) {
    next(err);
  }
}

function formatCitizen(c) {
  if (!c) return null;
  return {
    deviceId: c.deviceId,
    name: c.name,
    phone: c.phone,
    location: c.location?.coordinates
      ? { lat: c.location.coordinates[1], lng: c.location.coordinates[0] }
      : null,
    triageStatus: c.triageStatus,
    preferredLanguage: c.preferredLanguage,
    lastSeen: c.lastSeen,
    isOnline: c.isOnline,
    updatedAt: c.updatedAt,
  };
}

module.exports = {
  registerOrUpdate,
  getProfile,
  updateLocation,
  updateTriage,
  getNearby,
  listCitizens,
};
