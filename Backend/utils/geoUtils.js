/**
 * Geospatial utility functions for RESQ-MESH backend.
 */

const EARTH_RADIUS_KM = 6371;

/**
 * Haversine distance between two lat/lng points in kilometers.
 */
function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Convert radius in km to MongoDB-compatible radians for $centerSphere.
 */
function kmToRadians(km) {
  return km / EARTH_RADIUS_KM;
}

/**
 * Build a GeoJSON Point from lat/lng. MongoDB uses [lng, lat] order.
 */
function toGeoJsonPoint(lat, lng) {
  return {
    type: "Point",
    coordinates: [lng, lat],
  };
}

/**
 * Build a bounding box polygon from min/max lat/lng.
 * Returns a GeoJSON Polygon suitable for $geoWithin queries.
 */
function bboxToPolygon(minLat, maxLat, minLng, maxLng) {
  return {
    type: "Polygon",
    coordinates: [
      [
        [minLng, minLat],
        [maxLng, minLat],
        [maxLng, maxLat],
        [minLng, maxLat],
        [minLng, minLat], // close the ring
      ],
    ],
  };
}

/**
 * Parse a bbox query string "minLng,minLat,maxLng,maxLat" into an object.
 */
function parseBbox(bboxStr) {
  const parts = bboxStr.split(",").map(Number);
  if (parts.length !== 4 || parts.some(isNaN)) {
    return null;
  }
  return {
    minLng: parts[0],
    minLat: parts[1],
    maxLng: parts[2],
    maxLat: parts[3],
  };
}

/**
 * Estimate walking time in minutes given distance in meters.
 */
function estimateWalkingMin(distanceM, speedKmh = 4.5) {
  return Math.round((distanceM / 1000 / speedKmh) * 60);
}

module.exports = {
  haversineKm,
  kmToRadians,
  toGeoJsonPoint,
  bboxToPolygon,
  parseBbox,
  estimateWalkingMin,
  EARTH_RADIUS_KM,
};
