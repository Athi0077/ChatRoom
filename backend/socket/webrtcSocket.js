const registerWebRTCSocket = (io, socket) => {
  // When a user wants to send an offer to a specific peer
  socket.on("webrtc-offer", ({ targetSocketId, offer, user }) => {
    socket.to(targetSocketId).emit("webrtc-offer", {
      fromSocketId: socket.id,
      offer,
      user,
    });
  });

  // When a user responds with an answer
  socket.on("webrtc-answer", ({ targetSocketId, answer }) => {
    socket.to(targetSocketId).emit("webrtc-answer", {
      fromSocketId: socket.id,
      answer,
    });
  });

  // Ice candidates for NAT traversal
  socket.on("webrtc-ice-candidate", ({ targetSocketId, candidate }) => {
    socket.to(targetSocketId).emit("webrtc-ice-candidate", {
      fromSocketId: socket.id,
      candidate,
    });
  });
  
  // Handle mute/unmute state broadcast
  socket.on("toggle-mute", ({ roomId, isMuted }) => {
    socket.to(roomId).emit("user-mute-status", {
      socketId: socket.id,
      isMuted
    });
  });
};

module.exports = registerWebRTCSocket;
