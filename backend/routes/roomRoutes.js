const express = require("express");

const {
  createRoom,
  joinRoom,
  getRoom,
  endRoom,
} = require("../controllers/roomController");

const router = express.Router();

// Create a new room
router.post("/create", createRoom);

// Join an existing room
router.post("/join", joinRoom);

// Get room details
router.get("/:roomId", getRoom);

// End room
router.patch("/:roomId/end", endRoom);

module.exports = router;