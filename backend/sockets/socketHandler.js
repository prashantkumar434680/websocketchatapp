const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Room = require("../models/Room");
const Message = require("../models/Message");
const logger = require("../config/logger");

// Store active users and their socket connections
const activeUsers = new Map();
const typingUsers = new Map(); // roomId -> Set of userIds

module.exports = function (io) {
  // Socket authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on("connection", async (socket) => {
    try {
      logger.info(`User connected: ${socket.user.username} (${socket.userId})`);

      // Store user connection
      activeUsers.set(socket.userId, {
        socketId: socket.id,
        user: socket.user,
        joinedRooms: new Set()
      });

      // Update user online status
      await User.findByIdAndUpdate(socket.userId, { 
        isOnline: true,
        lastSeen: new Date()
      });

      // Join user to their rooms
      const userWithRooms = await User.findById(socket.userId).populate('joinedRooms');
      for (const room of userWithRooms.joinedRooms) {
        socket.join(room.roomId);
        activeUsers.get(socket.userId).joinedRooms.add(room.roomId);
        
        // Notify room members that user is online
        socket.to(room.roomId).emit('userOnline', {
          userId: socket.userId,
          username: socket.user.username
        });
      }

      // Handle joining a room
      socket.on("joinRoom", async (data) => {
        try {
          const { roomId } = data;
          
          const room = await Room.findOne({ roomId }).populate('members.user');
          if (!room) {
            socket.emit('error', { message: 'Room not found' });
            return;
          }

          // Check if user is a member
          const isMember = room.members.some(member => 
            member.user._id.toString() === socket.userId
          );

          if (!isMember) {
            socket.emit('error', { message: 'Access denied' });
            return;
          }

          socket.join(roomId);
          activeUsers.get(socket.userId).joinedRooms.add(roomId);

          // Get recent messages
          const messages = await Message.find({ room: room._id })
            .populate('sender', 'username avatar')
            .populate('replyTo', 'content sender')
            .populate('reactions.user', 'username')
            .sort({ createdAt: -1 })
            .limit(50);

          socket.emit('roomJoined', {
            room: room,
            messages: messages.reverse(),
            onlineMembers: getOnlineRoomMembers(roomId)
          });

          // Notify other room members
          socket.to(roomId).emit('userJoinedRoom', {
            userId: socket.userId,
            username: socket.user.username,
            avatar: socket.user.avatar
          });

          logger.info(`User ${socket.user.username} joined room ${roomId}`);
        } catch (error) {
          logger.error('Error joining room:', error);
          socket.emit('error', { message: 'Failed to join room' });
        }
      });

      // Handle leaving a room
      socket.on("leaveRoom", (data) => {
        try {
          const { roomId } = data;
          
          socket.leave(roomId);
          activeUsers.get(socket.userId).joinedRooms.delete(roomId);

          // Stop typing if user was typing
          if (typingUsers.has(roomId)) {
            typingUsers.get(roomId).delete(socket.userId);
            if (typingUsers.get(roomId).size === 0) {
              typingUsers.delete(roomId);
            }
          }

          // Notify other room members
          socket.to(roomId).emit('userLeftRoom', {
            userId: socket.userId,
            username: socket.user.username
          });

          socket.emit('roomLeft', { roomId });
          logger.info(`User ${socket.user.username} left room ${roomId}`);
        } catch (error) {
          logger.error('Error leaving room:', error);
        }
      });

      // Handle sending messages
      socket.on("sendMessage", async (data) => {
        try {
          const { roomId, content, messageType = 'text', fileUrl, fileName, replyTo } = data;

          if (!content || content.trim().length === 0) {
            socket.emit('error', { message: 'Message content is required' });
            return;
          }

          const room = await Room.findOne({ roomId });
          if (!room) {
            socket.emit('error', { message: 'Room not found' });
            return;
          }

          // Check if user is a member
          const isMember = room.members.some(member => 
            member.user.toString() === socket.userId
          );

          if (!isMember) {
            socket.emit('error', { message: 'Access denied' });
            return;
          }

          // Create message
          const messageData = {
            content: content.trim(),
            sender: socket.userId,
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

          // Send message to all room members
          io.to(roomId).emit("newMessage", populatedMessage);

          // Stop typing indicator for this user
          if (typingUsers.has(roomId)) {
            typingUsers.get(roomId).delete(socket.userId);
            socket.to(roomId).emit('userStoppedTyping', {
              userId: socket.userId,
              username: socket.user.username
            });
          }

          logger.info(`Message sent in room ${roomId} by ${socket.user.username}`);
        } catch (error) {
          logger.error('Error sending message:', error);
          socket.emit('error', { message: 'Failed to send message' });
        }
      });

      // Handle typing indicators
      socket.on("typing", (data) => {
        try {
          const { roomId, isTyping } = data;

          if (!typingUsers.has(roomId)) {
            typingUsers.set(roomId, new Set());
          }

          if (isTyping) {
            typingUsers.get(roomId).add(socket.userId);
            socket.to(roomId).emit('userTyping', {
              userId: socket.userId,
              username: socket.user.username
            });
          } else {
            typingUsers.get(roomId).delete(socket.userId);
            socket.to(roomId).emit('userStoppedTyping', {
              userId: socket.userId,
              username: socket.user.username
            });
          }
        } catch (error) {
          logger.error('Error handling typing:', error);
        }
      });

      // Handle message reactions
      socket.on("addReaction", async (data) => {
        try {
          const { messageId, emoji } = data;

          const message = await Message.findById(messageId);
          if (!message) {
            socket.emit('error', { message: 'Message not found' });
            return;
          }

          // Check if user already reacted with this emoji
          const existingReaction = message.reactions.find(reaction => 
            reaction.user.toString() === socket.userId && reaction.emoji === emoji
          );

          if (existingReaction) {
            // Remove reaction
            message.reactions = message.reactions.filter(reaction => 
              !(reaction.user.toString() === socket.userId && reaction.emoji === emoji)
            );
          } else {
            // Add reaction
            message.reactions.push({
              user: socket.userId,
              emoji
            });
          }

          await message.save();

          const populatedMessage = await Message.findById(message._id)
            .populate('sender', 'username avatar')
            .populate('reactions.user', 'username');

          // Find room and emit to all members
          const room = await Room.findById(message.room);
          io.to(room.roomId).emit('messageReactionUpdated', populatedMessage);

        } catch (error) {
          logger.error('Error handling reaction:', error);
          socket.emit('error', { message: 'Failed to update reaction' });
        }
      });

      // Handle private messages
      socket.on("sendPrivateMessage", async (data) => {
        try {
          const { recipientId, content } = data;

          if (!content || content.trim().length === 0) {
            socket.emit('error', { message: 'Message content is required' });
            return;
          }

          const recipient = await User.findById(recipientId);
          if (!recipient) {
            socket.emit('error', { message: 'Recipient not found' });
            return;
          }

          const messageData = {
            content: content.trim(),
            sender: socket.userId,
            recipient: recipientId,
            messageType: 'private'
          };

          // For now, we'll emit directly to users. In production, you'd want to store private messages
          const recipientConnection = activeUsers.get(recipientId);
          if (recipientConnection) {
            io.to(recipientConnection.socketId).emit('newPrivateMessage', {
              ...messageData,
              sender: {
                _id: socket.userId,
                username: socket.user.username,
                avatar: socket.user.avatar
              },
              createdAt: new Date()
            });
          }

          // Confirm to sender
          socket.emit('privateMessageSent', {
            ...messageData,
            recipient: {
              _id: recipientId,
              username: recipient.username,
              avatar: recipient.avatar
            },
            createdAt: new Date()
          });

        } catch (error) {
          logger.error('Error sending private message:', error);
          socket.emit('error', { message: 'Failed to send private message' });
        }
      });

      // Handle disconnect
      socket.on("disconnect", async () => {
        try {
          logger.info(`User disconnected: ${socket.user.username} (${socket.userId})`);

          // Update user offline status
          await User.findByIdAndUpdate(socket.userId, { 
            isOnline: false,
            lastSeen: new Date()
          });

          // Notify all joined rooms that user went offline
          const userConnection = activeUsers.get(socket.userId);
          if (userConnection) {
            for (const roomId of userConnection.joinedRooms) {
              socket.to(roomId).emit('userOffline', {
                userId: socket.userId,
                username: socket.user.username
              });

              // Remove from typing users
              if (typingUsers.has(roomId)) {
                typingUsers.get(roomId).delete(socket.userId);
                if (typingUsers.get(roomId).size === 0) {
                  typingUsers.delete(roomId);
                }
              }
            }
          }

          // Remove user from active users
          activeUsers.delete(socket.userId);
        } catch (error) {
          logger.error('Error handling disconnect:', error);
        }
      });

    } catch (error) {
      logger.error('Error in socket connection:', error);
      socket.disconnect();
    }
  });

  // Helper function to get online members in a room
  function getOnlineRoomMembers(roomId) {
    const onlineMembers = [];
    for (const [userId, connection] of activeUsers.entries()) {
      if (connection.joinedRooms.has(roomId)) {
        onlineMembers.push({
          userId,
          username: connection.user.username,
          avatar: connection.user.avatar
        });
      }
    }
    return onlineMembers;
  }
};