/**
 * Redis-based SOS deduplication.
 *
 * Uses Redis SET with TTL to track which (sourceNodeId, messageId) pairs
 * have already been processed. Falls back to a Set in memory if Redis
 * is unavailable.
 */

const { getRedis } = require("../config/db");
const { SOS_DEDUP_TTL, REDIS_SOS_DEDUP } = require("../config/constants");

// In-memory fallback when Redis is down
const memoryDedup = new Set();
const MEMORY_MAX = 10000;

/**
 * Check if this SOS has already been seen. If not, mark it.
 *
 * @param {number} sourceNodeId
 * @param {number} messageId
 * @returns {Promise<boolean>} true if duplicate
 */
async function isDuplicate(sourceNodeId, messageId) {
  const key = `${REDIS_SOS_DEDUP}:${sourceNodeId}:${messageId}`;
  const redis = getRedis();

  if (redis && redis.status === "ready") {
    try {
      // SET NX returns null if key already exists
      const result = await redis.set(key, "1", "EX", SOS_DEDUP_TTL, "NX");
      return result === null; // null means key existed = duplicate
    } catch {
      // Redis error — fall through to memory
    }
  }

  // Memory fallback
  if (memoryDedup.has(key)) {
    return true;
  }

  // Prevent unbounded memory growth
  if (memoryDedup.size >= MEMORY_MAX) {
    const first = memoryDedup.values().next().value;
    memoryDedup.delete(first);
  }

  memoryDedup.add(key);
  return false;
}

/**
 * Get dedup stats for the /mesh/stats endpoint.
 */
async function getStats() {
  const redis = getRedis();
  if (redis && redis.status === "ready") {
    try {
      const keys = await redis.keys(`${REDIS_SOS_DEDUP}:*`);
      return { engine: "redis", trackedKeys: keys.length };
    } catch {
      // fall through
    }
  }
  return { engine: "memory", trackedKeys: memoryDedup.size };
}

module.exports = { isDuplicate, getStats };
