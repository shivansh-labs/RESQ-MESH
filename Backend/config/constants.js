module.exports = {
  // 24-byte BLE SOS packet constants (matches Kotlin ResqPacket + Python gateway)
  PACKET_SIZE: 24,
  MAGIC: Buffer.from("RM"),
  VERSION: 1,
  TYPE_SOS: 1,

  // Default TTL for new SOS packets
  DEFAULT_TTL: 7,

  // Redis key prefixes
  REDIS_SOS_DEDUP: "sos:dedup",
  REDIS_ALERT_CACHE: "alert:cache",

  // Redis TTLs (seconds)
  SOS_DEDUP_TTL: 86400,        // 24 hours
  ALERT_CACHE_TTL: 300,         // 5 minutes (matches cap_feed.py INDEX_TTL)

  // Polling intervals (ms)
  ALERT_POLL_INTERVAL: 60000,   // 60 seconds
  GATEWAY_POLL_INTERVAL: 10000, // 10 seconds

  // Demo region: Delhi NCR
  DEMO_REGION: {
    name: "delhi-ncr",
    center: { lat: 28.6139, lng: 77.2090 },
    radiusKm: 15,
    bbox: {
      minLat: 28.50,
      maxLat: 28.75,
      minLng: 77.05,
      maxLng: 77.35,
    },
  },

  // A* routing defaults
  ROUTING: {
    GRID_RESOLUTION_M: 100,     // meters per cell
    FLOOD_PENALTY: Infinity,
    LOW_ELEVATION_PENALTY: 5.0,
    HIGH_GROUND_BONUS: 0.5,
    WALKING_SPEED_KMH: 4.5,
  },
};
