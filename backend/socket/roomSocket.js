const Room = require("../models/Room");

const registerRoomSocket = (io, socket) => {
  // Join Room
  socket.on("join-room", async ({ roomId, user }) => {
    try {
      socket.join(roomId);
      
      // Keep track of room and user info on the socket object
      socket.roomId = roomId;
      socket.user = user;

      // Add to DB (Optional, but good for tracking)
      await Room.findOneAndUpdate(
        { roomId },
        {
          $push: {
            participants: { socketId: socket.id, name: user.name, userId: user._id },
          },
        }
      );

      // Notify others
      socket.to(roomId).emit("user-joined", {
        socketId: socket.id,
        user,
      });
      
      // Send current participants to the newly joined user
      const roomDoc = await Room.findOne({ roomId });
      if (roomDoc) {
        socket.emit("room-participants", roomDoc.participants);
      }
    } catch (error) {
      console.error("Error joining room:", error);
      socket.emit("error", "Could not join room");
    }
  });

  // Leave Room
  const leaveRoom = async () => {
    if (socket.roomId) {
      const roomId = socket.roomId;
      
      await Room.findOneAndUpdate(
        { roomId },
        {
          $pull: { participants: { socketId: socket.id } },
        }
      );

      socket.to(roomId).emit("user-left", { socketId: socket.id });
      socket.leave(roomId);
      socket.roomId = null;
    }
  };

  socket.on("leave-room", leaveRoom);
  socket.on("disconnect", leaveRoom);

  // Admin: Kick Participant
  socket.on("kick-participant", async ({ roomId, targetSocketId }) => {
    // Ideally we should verify if the socket requesting this is the creator
    // For now, we trust the client or we could fetch the room and check
    io.to(targetSocketId).emit("kicked");
    const targetSocket = io.sockets.sockets.get(targetSocketId);
    if (targetSocket) {
      targetSocket.leave(roomId);
      targetSocket.roomId = null;
    }
    
    await Room.findOneAndUpdate(
      { roomId },
      {
        $pull: { participants: { socketId: targetSocketId } },
      }
    );
    
    io.to(roomId).emit("user-left", { socketId: targetSocketId });
  });

  // Admin: End Room
  socket.on("end-room", async ({ roomId }) => {
    io.to(roomId).emit("room-ended");
    
    const socketsInRoom = await io.in(roomId).fetchSockets();
    socketsInRoom.forEach(s => {
      s.leave(roomId);
      s.roomId = null;
    });

    await Room.findOneAndUpdate(
      { roomId },
      { isActive: false, participants: [] }
    );
  });
};

module.exports = registerRoomSocket;
