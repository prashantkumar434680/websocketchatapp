const express = require("express");
const crypto = require("crypto");
const Room = require("../models/Room");
const User = require("../models/User");
const Message = require("../models/Message");
const auth = require("../middleware/AuthMiddleware");

const router = express.Router();

// Create Room
router.post("/create", auth, async (req, res) => {
  try {
    const { name, description, isPrivate, maxMembers } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Room name is required"
      });
    }

    const roomId = crypto.randomUUID();

    const room = await Room.create({
      roomId,
      name: name.trim(),
      description: description?.trim() || "",
      createdBy: req.user._id,
      isPrivate: isPrivate || false,
      maxMembers: maxMembers || 100,
      members: [{
        user: req.user._id,
        role: 'admin',
        joinedAt: new Date()
      }]
    });

    // Add room to user's joined rooms
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { joinedRooms: room._id }
    });

    const populatedRoom = await Room.findById(room._id)
      .populate('createdBy', 'username email avatar')
      .populate('members.user', 'username email avatar isOnline');

    res.status(201).json({
      success: true,
      message: "Room created successfully",
      room: populatedRoom
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during room creation"
    });
  }
});

// Join Room
router.post("/join/:roomId", auth, async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findOne({ roomId });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found"
      });
    }

    // Check if user is already a member
    const isMember = room.members.some(member =>
      member.user.toString() === req.user._id.toString()
    );

    if (isMember) {
      return res.status(400).json({
        success: false,
        message: "You are already a member of this room"
      });
    }

    // Check room capacity
    if (room.members.length >= room.maxMembers) {
      return res.status(400).json({
        success: false,
        message: "Room is full"
      });
    }

    // Add user to room
    room.members.push({
      user: req.user._id,
      role: 'member',
      joinedAt: new Date()
    });

    await room.save();

    // Add room to user's joined rooms
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { joinedRooms: room._id }
    });

    // Create system message
    await Message.create({
      content: `${req.user.username} joined the room`,
      sender: req.user._id,
      room: room._id,
      messageType: 'system'
    });

    const populatedRoom = await Room.findById(room._id)
      .populate('createdBy', 'username email avatar')
      .populate('members.user', 'username email avatar isOnline');

    res.json({
      success: true,
      message: "Joined room successfully",
      room: populatedRoom
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during room join"
    });
  }
});

// Leave Room
router.post("/leave/:roomId", auth, async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findOne({ roomId });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found"
      });
    }

    // Check if user is a member
    const memberIndex = room.members.findIndex(member =>
      member.user.toString() === req.user._id.toString()
    );

    if (memberIndex === -1) {
      return res.status(400).json({
        success: false,
        message: "You are not a member of this room"
      });
    }

    // Remove user from room
    room.members.splice(memberIndex, 1);
    await room.save();

    // Remove room from user's joined rooms
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { joinedRooms: room._id }
    });

    // Create system message
    await Message.create({
      content: `${req.user.username} left the room`,
      sender: req.user._id,
      room: room._id,
      messageType: 'system'
    });

    // If room is empty and creator left, delete room
    if (room.members.length === 0) {
      await Room.findByIdAndDelete(room._id);
      await Message.deleteMany({ room: room._id });
    }

    res.json({
      success: true,
      message: "Left room successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during room leave"
    });
  }
});

// Get User's Rooms
router.get("/my-rooms", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'joinedRooms',
        populate: {
          path: 'members.user',
          select: 'username email avatar isOnline'
        }
      });

    res.json({
      success: true,
      rooms: user.joinedRooms
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching rooms"
    });
  }
});

// Get Room Details
router.get("/:roomId", auth, async (req, res) => {
  try {
    const { roomId } = req.params;

    const room = await Room.findOne({ roomId })
      .populate('createdBy', 'username email avatar')
      .populate('members.user', 'username email avatar isOnline lastSeen');

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found"
      });
    }

    // Check if user is a member
    const isMember = room.members.some(member =>
      member.user._id.toString() === req.user._id.toString()
    );

    if (!isMember && room.isPrivate) {
      return res.status(403).json({
        success: false,
        message: "Access denied to private room"
      });
    }

    res.json({
      success: true,
      room
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error fetching room details"
    });
  }
});

// Search Public Rooms
router.get("/search/public", auth, async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;

    const query = { isPrivate: false };
    if (q) {
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } }
      ];
    }

    const rooms = await Room.find(query)
      .populate('createdBy', 'username')
      .select('roomId name description members createdAt')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Room.countDocuments(query);

    res.json({
      success: true,
      rooms: rooms.map(room => ({
        ...room.toObject(),
        memberCount: room.members.length
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error searching rooms"
    });
  }
});

module.exports = router;