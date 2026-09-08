/**
 * Proxy service for the Python AI backend at :8100.
 * Handles: /alerts, /alerts/:id, /assess, /assess/feed, /predict
 */

const axios = require("axios");

const AI_URL = process.env.AI_SERVICE_URL || "http://localhost:8100";

const client = axios.create({
  baseURL: AI_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

/**
 * Get live NDMA SACHET CAP alerts with risk scores.
 */
async function getAlerts(limit = 20, districtCode = null) {
  const params = { limit };
  if (districtCode) params.district_code = districtCode;
  const { data } = await client.get("/alerts", { params });
  return data;
}

/**
 * Get alert index (headlines only — lightweight).
 */
async function getAlertIndex(limit = 100) {
  const { data } = await client.get("/alerts/index", { params: { limit } });
  return data;
}

/**
 * Get a single alert by identifier.
 */
async function getAlert(identifier) {
  const { data } = await client.get(`/alerts/${encodeURIComponent(identifier)}`);
  return data;
}

/**
 * Fuse one alert with local flood vulnerability.
 */
async function assessAlert(body) {
  const { data } = await client.post("/assess", body);
  return data;
}

/**
 * All live alerts ranked by how much they matter at a location.
 * This is the main endpoint the app calls.
 */
async function assessFeed(body) {
  const { data } = await client.post("/assess/feed", body);
  return data;
}

/**
 * Structural flood vulnerability prediction (no live alert).
 */
async function predictFlood(features) {
  const { data } = await client.post("/predict", features);
  return data;
}

/**
 * Health check for the AI service.
 */
async function healthCheck() {
  try {
    const { data } = await client.get("/health");
    return { available: true, ...data };
  } catch (err) {
    return { available: false, error: err.message };
  }
}

module.exports = {
  getAlerts,
  getAlertIndex,
  getAlert,
  assessAlert,
  assessFeed,
  predictFlood,
  healthCheck,
};
