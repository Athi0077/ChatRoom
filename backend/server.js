require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");
const initializeSocket = require("./socket");

const app = require("./app");
const connectDB = require("./config/db");

// Connect Database
connectDB();

// Create HTTP Server
const server = http.createServer(app);

// Initialize Socket.IO
const io = initializeSocket(server);

// Start Server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});