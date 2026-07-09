const express = require("express");
const cors = require("cors");
const dns = require("node:dns")
dns.setServers(['8.8.8.8', '8.8.4.4'])

const roomRoutes = require("./routes/roomRoutes");

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check Route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "🚀 EchoRoom Server is Running",
  });
});

// Routes
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);

module.exports = app;