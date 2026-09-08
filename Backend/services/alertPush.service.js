/**
 * Alert push service — polls the AI service for new alerts
 * and broadcasts via Socket.io to connected mobile clients.
 */

const aiProxy = require("./aiProxy.service");

let io = null;
let lastAlertIds = new Set();

function setIo(socketIo) {
  io = socketIo;
}

/**
 * Check for new alerts and push to all connected clients.
 * Called by the cron job every 60 seconds.
 */
async function pollAndPush() {
  try {
    const data = await aiProxy.getAlertIndex(50);
    if (!data || !data.items) return;

    const currentIds = new Set(data.items.map((item) => item.identifier));

    // Find newly appeared alerts
    const newAlerts = data.items.filter(
      (item) => !lastAlertIds.has(item.identifier)
    );

    if (newAlerts.length > 0 && lastAlertIds.size > 0 && io) {
      // Don't push on first poll (initial load), only on subsequent new alerts
      for (const alert of newAlerts) {
        console.log(`🚨 New alert detected: ${alert.headline}`);
        io.emit("alert:new", {
          identifier: alert.identifier,
          headline: alert.headline,
          category: alert.category,
          sender: alert.sender,
          published: alert.published,
        });
      }
    }

    lastAlertIds = currentIds;
  } catch (err) {
    // AI service offline — don't crash, just skip this cycle
    console.warn("Alert poll failed:", err.message);
  }
}

module.exports = { setIo, pollAndPush };
