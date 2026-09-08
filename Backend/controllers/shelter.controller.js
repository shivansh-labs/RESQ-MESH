/**
 * Shelter controller — nearby shelter search with 2dsphere queries
 * and static fallback for demo / offline operation.
 */

const fs = require("fs");
const path = require("path");
const Shelter = require("../models/Shelter");
const { haversineKm } = require("../utils/geoUtils");
const { isMongoConnected } = require("../config/db");

let staticShelters = null;

function getStaticShelters() {
  if (!staticShelters) {
    try {
      const p = path.join(__dirname, "../data/delhi-ncr/shelters.json");
      staticShelters = JSON.parse(fs.readFileSync(p, "utf-8"));
    } catch {
      staticShelters = [];
    }
  }
  return staticShelters;
}

// GET /api/v1/shelters/nearby?lat=&lng=&radiusKm=
async function nearbyShelters(req, res, next) {
  try {
    const { lat, lng, radiusKm = 10 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: "lat and lng are required" });
    }

    const cLat = Number(lat);
    const cLng = Number(lng);
    const rad = Number(radiusKm);

    let shelters = [];
    if (isMongoConnected()) {
      try {
        shelters = await Shelter.find({
          isActive: true,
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
          .limit(20)
          .lean();
      } catch {
        // ignore
      }
    }

    // Fallback to static demo data if MongoDB returned no results
    if (shelters.length === 0) {
      const all = getStaticShelters();
      shelters = all
        .map((s) => ({
          ...s,
          distanceKm: Math.round(haversineKm(cLat, cLng, s.location.lat, s.location.lng) * 10) / 10,
        }))
        .filter((s) => s.distanceKm <= rad)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 20);

      return res.json({
        count: shelters.length,
        center: { lat: cLat, lng: cLng },
        radiusKm: rad,
        source: "demo-data",
        items: shelters,
      });
    }

    res.json({
      count: shelters.length,
      center: { lat: cLat, lng: cLng },
      radiusKm: rad,
      source: "database",
      items: shelters.map(formatShelter),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/shelters/:id
async function getShelter(req, res, next) {
  try {
    let shelter = null;
    if (isMongoConnected()) {
      try {
        shelter = await Shelter.findById(req.params.id).lean();
      } catch {
        // ignore
      }
    }

    if (!shelter) {
      const all = getStaticShelters();
      const match = all.find((s) => s.id === req.params.id || s._id === req.params.id);
      if (match) {
        return res.json(match);
      }
      return res.status(404).json({ error: "Shelter not found" });
    }

    res.json(formatShelter(shelter));
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/shelters — all shelters (demo)
async function listShelters(req, res, next) {
  try {
    let shelters = [];
    if (isMongoConnected()) {
      try {
        shelters = await Shelter.find({ isActive: true })
          .sort({ name: 1 })
          .lean();
      } catch {
        // ignore
      }
    }

    if (shelters.length === 0) {
      return res.json({
        count: getStaticShelters().length,
        source: "demo-data",
        items: getStaticShelters(),
      });
    }

    res.json({
      count: shelters.length,
      source: "database",
      items: shelters.map(formatShelter),
    });
  } catch (err) {
    next(err);
  }
}

function formatShelter(s) {
  return {
    id: s._id || s.id,
    name: s.name,
    location: {
      lat: s.location.coordinates ? s.location.coordinates[1] : s.location.lat,
      lng: s.location.coordinates ? s.location.coordinates[0] : s.location.lng,
    },
    elevationM: s.elevationM,
    capacity: s.capacity,
    currentOccupancy: s.currentOccupancy,
    type: s.type,
    amenities: s.amenities,
    contact: s.contact,
    address: s.address,
  };
}

module.exports = { nearbyShelters, getShelter, listShelters };
