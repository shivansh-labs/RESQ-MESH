/**
 * RESQ-MESH Backend Server
 *
 * Node.js + Express + Socket.io + MongoDB (2dsphere) + Redis
 * Orchestration layer for the Android mobile app, proxying to:
 *   - Python AI Service (:8100) — CAP alerts, flood prediction, risk assessment
 *   - Python BLE Gateway (:8000) — SOS packet ingestion from mesh network
 */

require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const compression = require("compression");
const morgan = require("morgan");
const cron = require("node-cron");

const { connectMongo, connectRedis } = require("./config/db");
const { setupSocket } = require("./socket");
const errorHandler = require("./middleware/errorHandler");

// Services
const { setIo: setGatewayIo, syncFromGateway } = require("./services/gatewaySync.service");
const { setIo: setAlertIo, pollAndPush } = require("./services/alertPush.service");
const aiProxy = require("./services/aiProxy.service");

// Routes
const alertRoutes = require("./routes/alert.routes");
const sosRoutes = require("./routes/sos.routes");
const meshRoutes = require("./routes/mesh.routes");
const shelterRoutes = require("./routes/shelter.routes");
const mapRoutes = require("./routes/map.routes");
const predictRoutes = require("./routes/predict.routes");
const citizenRoutes = require("./routes/citizen.routes");

// --------------------------------------------------------------------------
// App setup
// --------------------------------------------------------------------------

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

// Make io accessible in controllers via req.app.get('io')
app.set("io", io);

// --------------------------------------------------------------------------
// Middleware
// --------------------------------------------------------------------------

app.use(cors());
app.use(compression());
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// --------------------------------------------------------------------------
// API Routes
// --------------------------------------------------------------------------

app.get("/api/v1/health", async (_req, res) => {
  const aiHealth = await aiProxy.healthCheck();
  const { isMongoConnected } = require("./config/db");
  res.json({
    status: "ok",
    service: "RESQ-MESH Backend",
    version: "1.0.0",
    uptime: Math.round(process.uptime()),
    database: {
      mongodb: isMongoConnected() ? "connected" : "fallback/demo-mode",
    },
    connections: {
      ai: aiHealth,
      socketClients: io.engine.clientsCount,
    },
  });
});

app.use("/api/v1/alerts", alertRoutes);
app.use("/api/v1/sos", sosRoutes);
app.use("/api/v1/mesh", meshRoutes);
app.use("/api/v1/shelters", shelterRoutes);
app.use("/api/v1/map", mapRoutes);
app.use("/api/v1/predict", predictRoutes);
app.use("/api/v1/citizens", citizenRoutes);

// --------------------------------------------------------------------------
// Error handling
// --------------------------------------------------------------------------

app.use(errorHandler);

// --------------------------------------------------------------------------
// Start server
// --------------------------------------------------------------------------

const PORT = process.env.PORT || 8080;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/RESQ-MESH";
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

async function start() {
  // 1. Connect databases
  await connectMongo(MONGO_URI);
  connectRedis(REDIS_URL);

  // 2. Setup Socket.io
  setupSocket(io);
  setGatewayIo(io);
  setAlertIo(io);

  // 3. Start the HTTP + WebSocket server
  server.listen(PORT, () => {
    console.log(`\n🚀 RESQ-MESH Backend running on port ${PORT}`);
    console.log(`   REST API:    http://localhost:${PORT}/api/v1/health`);
    console.log(`   Socket.io:   ws://localhost:${PORT}`);
    console.log(`   AI Service:  ${process.env.AI_SERVICE_URL || "http://localhost:8100"}`);
    console.log(`   BLE Gateway: ${process.env.BLE_GATEWAY_URL || "http://localhost:8000"}\n`);
  });

  // 4. Start background workers

  // Poll AI service for new alerts every 60 seconds
  cron.schedule("* * * * *", () => {
    pollAndPush().catch((err) =>
      console.warn("Alert poll error:", err.message)
    );
  });

  // Poll BLE gateway for new SOS packets every 10 seconds
  setInterval(() => {
    syncFromGateway().catch((err) =>
      console.warn("Gateway sync error:", err.message)
    );
  }, 10000);

  console.log("⏰ Background workers started:");
  console.log("   - Alert poller:   every 60s (→ AI service → Socket.io push)");
  console.log("   - Gateway sync:   every 10s (→ BLE gateway → MongoDB)");
}

// --------------------------------------------------------------------------
// Graceful shutdown
// --------------------------------------------------------------------------

function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  server.close(() => {
    const mongoose = require("mongoose");
    mongoose.disconnect().then(() => {
      console.log("✅ Server shut down cleanly");
      process.exit(0);
    });
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Start
start().catch((err) => {
  console.error("❌ Failed to start server:", err);
  process.exit(1);
});
