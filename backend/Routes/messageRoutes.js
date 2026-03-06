const express = require("express");
const Message = require("../models/Message");
const Room = require("../models/Room");
const auth = require("../middleware/AuthMiddleware");
const { validateMessage } = require("../middleware/validation");

const router = express.Router();

// Get Room Messages
router.get("/room/:roomId", auth, async (req, res) => {
  try {
    const { roomId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    // Find room and check if user is a member
    const room = await Room.findOne({ roomId });
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found"
      });
    }

    const isMember = room.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You are not a member of this room."
      });
    }

    // Get messages
    const messages = await Message.find({ room: room._id })
      .populate('sender', 'username avatar')
      .populate('replyTo', 'content sender')
      .populate('reactions.user', 'username')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Message.countDocuments({ room: room._id });

    res.json({
      success: true,
      messages: messages.reverse(), // Reverse to show oldest first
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
      message: "Server error fetching messages"
    });
  }
});

// Send Message
router.post("/send", auth, validateMessage, async (req, res) => {
  try {
    const { content, roomId, messageType = 'text', fileUrl, fileName, replyTo } = req.body;

    // Find room and check if user is a member
    const room = await Room.findOne({ roomId });
    
    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found"
      });
    }

    const isMember = room.members.some(member => 
      member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You are not a member of this room."
      });
    }

    // Create message
    const messageData = {
      content,
      sender: req.user._id,
      room: room._id,
      messageType
    };

    if (fileUrl) messageData.fileUrl = fileUrl;
    if (fileName) messageData.fileName = fileName;
    if (replyTo) messageData.replyTo = replyTo;

    const message = await Message.create(messageData);

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username avatar')
      .populate('replyTo', 'content sender')
      .populate('reactions.user', 'username');

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: populatedMessage
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error sending message"
    });
  }
});

// Edit Message
router.put("/:messageId", auth, validateMessage, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found"
      });
    }

    // Check if user is the sender
    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own messages"
      });
    }

    // Check if message is older than 15 minutes
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    if (message.createdAt < fifteenMinutesAgo) {
      return res.status(400).json({
        success: false,
        message: "Messages can only be edited within 15 minutes"
      });
    }

    message.content = content;
    message.isEdited = true;
    message.editedAt = new Date();
    await message.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username avatar')
      .populate('replyTo', 'content sender')
      .populate('reactions.user', 'username');

    res.json({
      success: true,
      message: "Message updated successfully",
      data: populatedMessage
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error updating message"
    });
  }
});

// Delete Message
router.delete("/:messageId", auth, async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found"
      });
    }

    // Check if user is the sender or room admin
    const room = await Room.findById(message.room);
    const isAdmin = room.members.some(member => 
      member.user.toString() === req.user._id.toString() && member.role === 'admin'
    );

    if (message.sender.toString() !== req.user._id.toString() && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own messages or you must be a room admin"
      });
    }

    await Message.findByIdAndDelete(messageId);

    res.json({
      success: true,
      message: "Message deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error deleting message"
    });
  }
});

// Add Reaction
router.post("/:messageId/react", auth, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;

    if (!emoji) {
      return res.status(400).json({
        success: false,
        message: "Emoji is required"
      });
    }

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found"
      });
    }

    // Check if user already reacted with this emoji
    const existingReaction = message.reactions.find(reaction => 
      reaction.user.toString() === req.user._id.toString() && reaction.emoji === emoji
    );

    if (existingReaction) {
      // Remove reaction
      message.reactions = message.reactions.filter(reaction => 
        !(reaction.user.toString() === req.user._id.toString() && reaction.emoji === emoji)
      );
    } else {
      // Add reaction
      message.reactions.push({
        user: req.user._id,
        emoji
      });
    }

    await message.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username avatar')
      .populate('reactions.user', 'username');

    res.json({
      success: true,
      message: existingReaction ? "Reaction removed" : "Reaction added",
      data: populatedMessage
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error handling reaction"
    });
  }
});

module.exports = router;