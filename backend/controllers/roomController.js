const { v4: uuidv4 } = require("uuid");
const Room = require("../models/Room");

// Generate Room ID
const generateRoomId = () => {
  return `ROOM-${uuidv4().split("-")[0].toUpperCase()}`;
};

// Create Room
const createRoom = async (req, res) => {
  try {
    const { createdBy } = req.body;

    if (!createdBy) {
      return res.status(400).json({
        success: false,
        message: "Creator name is required",
      });
    }

    const room = await Room.create({
      roomId: generateRoomId(),
      createdBy,
      participants: [],
    });

    res.status(201).json({
      success: true,
      message: "Room created successfully",
      room,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Join Room
const joinRoom = async (req, res) => {
  try {
    const { roomId, name } = req.body;

    const room = await Room.findOne({
      roomId,
      isActive: true,
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    res.status(200).json({
      success: true,
      room,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Room Details
const getRoom = async (req, res) => {
  try {
    const room = await Room.findOne({
      roomId: req.params.roomId,
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    res.json({
      success: true,
      room,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// End Room
const endRoom = async (req, res) => {
  try {
    const room = await Room.findOne({
      roomId: req.params.roomId,
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    room.isActive = false;
    await room.save();

    res.json({
      success: true,
      message: "Room ended successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createRoom,
  joinRoom,
  getRoom,
  endRoom,
};