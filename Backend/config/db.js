const mongoose = require("mongoose");
const Redis = require("ioredis");

// Never buffer Mongoose commands when disconnected — fail fast or use fallback
mongoose.set("bufferCommands", false);

let redis = null;
let mongoConnected = false;

async function connectMongo(uri) {
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2500, // fail fast if no local mongo
    });
    mongoConnected = true;
    console.log("✅ MongoDB connected:", uri);
  } catch (err) {
    mongoConnected = false;
    console.warn(
      `⚠️  MongoDB connection failed (${err.message}). Running in fallback/demo mode.`
    );
    console.warn(
      "    (Shelters, hazard zones, offline map pack, and safe routing will use seeded Delhi NCR data)"
    );

    // Try reconnecting in the background every 15 seconds
    const interval = setInterval(async () => {
      try {
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
        mongoConnected = true;
        console.log("✅ MongoDB reconnected successfully:", uri);
        clearInterval(interval);
      } catch {
        // still down, continue retry
      }
    }, 15000);
    interval.unref(); // don't prevent process from exiting
  }
}

function isMongoConnected() {
  return mongoConnected && mongoose.connection.readyState === 1;
}

function connectRedis(url) {
  redis = new Redis(url, {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      if (times > 5) {
        console.warn("⚠️  Redis unavailable — running without cache/dedup");
        return null; // stop retrying
      }
      return Math.min(times * 200, 2000);
    },
    lazyConnect: true,
  });

  redis.on("connect", () => console.log("✅ Redis connected:", url));
  redis.on("error", (err) => {
    if (err.code !== "ECONNREFUSED") {
      console.error("❌ Redis error:", err.message);
    }
  });

  // Don't block startup if Redis is down — degrade gracefully
  redis.connect().catch(() => {
    console.warn("⚠️  Redis not available — SOS dedup and caching disabled");
  });

  return redis;
}

function getRedis() {
  return redis;
}

module.exports = { connectMongo, isMongoConnected, connectRedis, getRedis };
