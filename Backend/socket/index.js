/**
 * Socket.io event handlers for real-time communication with the Android app.
 */

function setupSocket(io) {
  io.on("connection", (socket) => {
    console.log(`📱 Client connected: ${socket.id}`);

    // Client reports their GPS location
    socket.on("location:update", (data) => {
      if (data && data.lat && data.lng) {
        // Store in socket data for targeted alert push
        socket.data.location = { lat: data.lat, lng: data.lng };
      }
    });

    // Client self-reports triage status
    socket.on("triage:update", (data) => {
      if (data && data.status) {
        socket.data.triageStatus = data.status;
        // Broadcast to all other clients
        socket.broadcast.emit("triage:peer-update", {
          socketId: socket.id,
          status: data.status,
        });
      }
    });

    socket.on("disconnect", (reason) => {
      console.log(`📱 Client disconnected: ${socket.id} (${reason})`);
    });
  });

  console.log("🔌 Socket.io ready");
}

module.exports = { setupSocket };
