const { Server } = require("socket.io");

const registerRoomSocket = require("./roomSocket");
const registerChatSocket = require("./chatSocket");
const registerWebRTCSocket = require("./webrtcSocket");

const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log(`🟢 ${socket.id} connected`);

    registerRoomSocket(io, socket);
    registerChatSocket(io, socket);
    registerWebRTCSocket(io, socket);

    socket.on("disconnect", () => {
      console.log(`🔴 ${socket.id} disconnected`);
    });
  });

  return io;
};

module.exports = initializeSocket;