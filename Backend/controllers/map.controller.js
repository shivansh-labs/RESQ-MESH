/**
 * Map & routing controller — safe routes, elevation, hazard zones, offline packs.
 */const fs = require("fs");
const path = require("path");
const { computeSafeRoute } = require("../services/routing.service");
const ElevationTile = require("../models/ElevationTile");
const HazardZone = require("../models/HazardZone");
const Shelter = require("../models/Shelter");
const { parseBbox, bboxToPolygon } = require("../utils/geoUtils");
const { DEMO_REGION } = require("../config/constants");
const { isMongoConnected } = require("../config/db");

function loadStaticJson(filename) {
  try {
    const p = path.join(__dirname, `../data/delhi-ncr/${filename}`);
    return JSON.parse(fs.readFileSync(p, "utf-8"));
  } catch {
    return null;
  }
}

// POST /api/v1/map/route/safe
async function safeRoute(req, res, next) {
  try {
    const { origin, destination, avoidFloodZones = true, preferHighGround = true } =
      req.body;

    if (!origin || !origin.lat || !origin.lng) {
      return res.status(400).json({ error: "origin with lat and lng are required" });
    }

    const dest = destination === "nearest_shelter" ? "nearest_shelter" : destination;
    if (dest !== "nearest_shelter" && (!dest || !dest.lat || !dest.lng)) {
      return res.status(400).json({
        error: 'destination must be { lat, lng } or "nearest_shelter"',
      });
    }

    const result = await computeSafeRoute(origin, dest, {
      avoidFloodZones,
      preferHighGround,
    });

    res.json(result);
  } catch (err) {
    if (err.message.includes("No") || err.message.includes("not found")) {
      return res.status(404).json({ error: err.message });
    }
    next(err);
  }
}

// GET /api/v1/map/elevation?lat=&lng=
async function getElevation(req, res, next) {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ error: "lat and lng are required" });
    }

    let tile = null;
    if (isMongoConnected()) {
      try {
        tile = await ElevationTile.findOne({});
      } catch {
        // ignore
      }
    }

    if (!tile) {
      tile = loadStaticJson("elevation-grid.json");
    }

    if (!tile) {
      return res.status(404).json({ error: "No elevation data available" });
    }

    const bounds = DEMO_REGION.bbox;
    const row = Math.floor(
      ((bounds.maxLat - Number(lat)) / (bounds.maxLat - bounds.minLat)) *
        (tile.gridSize.rows - 1)
    );
    const col = Math.floor(
      ((Number(lng) - bounds.minLng) / (bounds.maxLng - bounds.minLng)) *
        (tile.gridSize.cols - 1)
    );

    const clampedRow = Math.max(0, Math.min(tile.gridSize.rows - 1, row));
    const clampedCol = Math.max(0, Math.min(tile.gridSize.cols - 1, col));

    const elevation = tile.elevationGrid[clampedRow]?.[clampedCol] ?? null;

    res.json({
      lat: Number(lat),
      lng: Number(lng),
      elevationM: elevation,
      source: tile.source || "demo-static",
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/map/hazard-zones?bbox=
async function getHazardZones(req, res, next) {
  try {
    const { bbox } = req.query;

    let query = { isActive: true };
    let polygon = null;

    if (bbox) {
      const parsed = parseBbox(bbox);
      if (!parsed) {
        return res.status(400).json({ error: "Invalid bbox format" });
      }
      polygon = bboxToPolygon(
        parsed.minLat,
        parsed.maxLat,
        parsed.minLng,
        parsed.maxLng
      );
      query.geometry = { $geoIntersects: { $geometry: polygon } };
    }

    let zones = [];
    if (isMongoConnected()) {
      try {
        zones = await HazardZone.find(query).lean();
      } catch {
        // ignore
      }
    }

    // Fallback to static data
    if (zones.length === 0) {
      const staticZones = loadStaticJson("hazard-zones.json") || [];
      return res.json({
        count: staticZones.length,
        source: "demo-static",
        items: staticZones,
      });
    }

    res.json({
      count: zones.length,
      source: "database",
      items: zones.map((z) => ({
        id: z._id,
        name: z.name,
        hazardType: z.hazardType,
        riskLevel: z.riskLevel,
        geometry: z.geometry,
        minElevationM: z.minElevationM,
        maxElevationM: z.maxElevationM,
      })),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/v1/map/offline-pack?region=delhi-ncr
async function offlinePack(req, res, next) {
  try {
    const { region = "delhi-ncr" } = req.query;

    if (region !== "delhi-ncr") {
      return res
        .status(404)
        .json({ error: "Only delhi-ncr region is available in demo mode" });
    }

    // Build the offline data bundle
    let tile = null;
    let hazardZones = [];
    let shelters = [];

    if (isMongoConnected()) {
      try {
        [tile, hazardZones, shelters] = await Promise.all([
          ElevationTile.findOne({}).lean(),
          HazardZone.find({ isActive: true }).lean(),
          Shelter.find({ isActive: true }).lean(),
        ]);
      } catch {
        // ignore
      }
    }

    if (!tile) {
      tile = loadStaticJson("elevation-grid.json");
    }

    if (!hazardZones || hazardZones.length === 0) {
      hazardZones = loadStaticJson("hazard-zones.json") || [];
    }

    if (!shelters || shelters.length === 0) {
      shelters = loadStaticJson("shelters.json") || [];
    }

    res.json({
      region,
      bounds: DEMO_REGION.bbox,
      center: DEMO_REGION.center,
      generatedAt: new Date().toISOString(),
      elevation: tile
        ? {
            gridSize: tile.gridSize,
            resolution: tile.resolution,
            grid: tile.elevationGrid,
          }
        : null,
      hazardZones: hazardZones.map((z) => ({
        name: z.name,
        hazardType: z.hazardType,
        riskLevel: z.riskLevel,
        geometry: z.geometry,
      })),
      shelters: shelters.map((s) => ({
        id: s._id || s.id,
        name: s.name,
        location: s.location.coordinates
          ? { lat: s.location.coordinates[1], lng: s.location.coordinates[0] }
          : s.location,
        elevationM: s.elevationM,
        capacity: s.capacity,
        type: s.type,
        amenities: s.amenities,
      })),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { safeRoute, getElevation, getHazardZones, offlinePack };
