const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Session = require('../models/Session');
const ChatMessage = require('../models/ChatMessage');
const aiNetworkingService = require('../services/aiNetworkingService');

const connectedUsers = new Map(); // userId -> socketId
const userSessions = new Map(); // userId -> sessionId
const sessionParticipants = new Map(); // sessionId -> Set of userIds

const setupSocketHandlers = (io) => {
  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization;
      
      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id username firstName lastName profilePicture');
      
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id;
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.user.username} (${socket.userId})`);
    
    // Store user connection
    connectedUsers.set(socket.userId.toString(), socket.id);
    
    // Update user's last active status
    updateUserStatus(socket.userId, 'online');

    // Handle joining a session
    socket.on('join_session', async (data) => {
      try {
        const { sessionId } = data;
        
        if (!sessionId) {
          socket.emit('error', { message: 'Session ID is required' });
          return;
        }

        const session = await Session.findById(sessionId);
        if (!session) {
          socket.emit('error', { message: 'Session not found' });
          return;
        }

        // Check if user can join
        if (!session.canJoin) {
          socket.emit('error', { message: 'Cannot join this session' });
          return;
        }

        // Leave previous session if any
        if (userSessions.has(socket.userId.toString())) {
          const previousSessionId = userSessions.get(socket.userId.toString());
          socket.leave(previousSessionId);
          
          // Remove from previous session participants
          if (sessionParticipants.has(previousSessionId)) {
            sessionParticipants.get(previousSessionId).delete(socket.userId.toString());
          }
        }

        // Join new session
        socket.join(sessionId);
        userSessions.set(socket.userId.toString(), sessionId);
        
        // Add to session participants
        if (!sessionParticipants.has(sessionId)) {
          sessionParticipants.set(sessionId, new Set());
        }
        sessionParticipants.get(sessionId).add(socket.userId.toString());

        // Add user to session participants
        await session.addParticipant(socket.userId);

        // Notify others in the session
        socket.to(sessionId).emit('user_joined_session', {
          userId: socket.userId,
          username: socket.user.username,
          firstName: socket.user.firstName,
          lastName: socket.user.lastName,
          profilePicture: socket.user.profilePicture,
          timestamp: new Date()
        });

        // Send session info to user
        socket.emit('session_joined', {
          sessionId,
          title: session.title,
          participants: session.currentParticipants,
          maxParticipants: session.maxParticipants
        });

        // Send recent chat messages
        const recentMessages = await ChatMessage.getRecentMessages(sessionId, 50);
        socket.emit('chat_history', recentMessages);

        console.log(`👥 User ${socket.user.username} joined session ${sessionId}`);
        
      } catch (error) {
        console.error('Error joining session:', error);
        socket.emit('error', { message: 'Failed to join session' });
      }
    });

    // Handle leaving a session
    socket.on('leave_session', async (data) => {
      try {
        const { sessionId } = data;
        
        if (sessionId) {
          socket.leave(sessionId);
          
          // Remove from session participants
          if (sessionParticipants.has(sessionId)) {
            sessionParticipants.get(sessionId).delete(socket.userId.toString());
          }
          
          // Remove from user sessions
          userSessions.delete(socket.userId.toString());
          
          // Update session participant count
          const session = await Session.findById(sessionId);
          if (session) {
            await session.removeParticipant(socket.userId);
          }
          
          // Notify others
          socket.to(sessionId).emit('user_left_session', {
            userId: socket.userId,
            username: socket.user.username,
            timestamp: new Date()
          });
          
          console.log(`👋 User ${socket.user.username} left session ${sessionId}`);
        }
      } catch (error) {
        console.error('Error leaving session:', error);
      }
    });

    // Handle chat messages
    socket.on('send_message', async (data) => {
      try {
        const { sessionId, message, messageType = 'text', replyTo } = data;
        
        if (!sessionId || !message) {
          socket.emit('error', { message: 'Session ID and message are required' });
          return;
        }

        // Check if user is in the session
        if (!userSessions.has(socket.userId.toString()) || 
            userSessions.get(socket.userId.toString()) !== sessionId) {
          socket.emit('error', { message: 'You are not in this session' });
          return;
        }

        // Create chat message
        const chatMessage = new ChatMessage({
          sessionId,
          eventId: data.eventId,
          userId: socket.userId,
          message: message.trim(),
          messageType,
          replyTo
        });

        // Analyze message with AI for moderation
        if (process.env.OPENAI_API_KEY) {
          try {
            const analysis = await analyzeMessageWithAI(message);
            chatMessage.aiAnalysis = analysis;
            
            // Auto-moderate toxic content
            if (analysis.toxicity > 0.8) {
              chatMessage.moderation = {
                isModerated: true,
                reason: 'Automatically flagged for inappropriate content',
                action: 'hidden'
              };
            }
          } catch (error) {
            console.error('AI analysis failed:', error);
          }
        }

        await chatMessage.save();

        // Populate user info
        await chatMessage.populate('userId', 'firstName lastName username profilePicture');
        if (replyTo) {
          await chatMessage.populate('replyTo', 'message userId');
        }

        // Broadcast to session
        const messageData = {
          _id: chatMessage._id,
          sessionId: chatMessage.sessionId,
          eventId: chatMessage.eventId,
          userId: chatMessage.userId,
          message: chatMessage.message,
          messageType: chatMessage.messageType,
          replyTo: chatMessage.replyTo,
          timestamp: chatMessage.createdAt,
          aiAnalysis: chatMessage.aiAnalysis,
          moderation: chatMessage.moderation
        };

        io.to(sessionId).emit('new_message', messageData);

        // Update session analytics
        const session = await Session.findById(sessionId);
        if (session) {
          session.analytics.totalChatMessages++;
          await session.save();
        }

        console.log(`💬 Message sent in session ${sessionId} by ${socket.user.username}`);
        
      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle message reactions
    socket.on('react_to_message', async (data) => {
      try {
        const { messageId, emoji } = data;
        
        const chatMessage = await ChatMessage.findById(messageId);
        if (!chatMessage) {
          socket.emit('error', { message: 'Message not found' });
          return;
        }

        await chatMessage.addReaction(socket.userId, emoji);
        
        // Broadcast reaction to session
        io.to(chatMessage.sessionId.toString()).emit('message_reaction', {
          messageId,
          userId: socket.userId,
          emoji,
          timestamp: new Date()
        });
        
      } catch (error) {
        console.error('Error adding reaction:', error);
        socket.emit('error', { message: 'Failed to add reaction' });
      }
    });

    // Handle Q&A questions
    socket.on('ask_question', async (data) => {
      try {
        const { sessionId, question } = data;
        
        if (!sessionId || !question) {
          socket.emit('error', { message: 'Session ID and question are required' });
          return;
        }

        const session = await Session.findById(sessionId);
        if (!session) {
          socket.emit('error', { message: 'Session not found' });
          return;
        }

        // Add question to session
        session.qa.questions.push({
          userId: socket.userId,
          question: question.trim(),
          timestamp: new Date()
        });

        await session.save();

        // Broadcast question to session
        const questionData = {
          _id: session.qa.questions[session.qa.questions.length - 1]._id,
          userId: socket.userId,
          question: question.trim(),
          timestamp: new Date(),
          isAnswered: false
        };

        io.to(sessionId).emit('new_question', questionData);
        
        // Update analytics
        session.analytics.totalQuestions++;
        await session.save();
        
        console.log(`❓ Question asked in session ${sessionId} by ${socket.user.username}`);
        
      } catch (error) {
        console.error('Error asking question:', error);
        socket.emit('error', { message: 'Failed to ask question' });
      }
    });

    // Handle AI networking requests
    socket.on('request_networking_matches', async (data) => {
      try {
        const { eventId, limit = 5 } = data;
        
        if (!eventId) {
          socket.emit('error', { message: 'Event ID is required' });
          return;
        }

        // Generate AI networking matches
        const matches = await aiNetworkingService.generateNetworkingMatches(
          socket.userId, 
          eventId, 
          limit
        );

        socket.emit('networking_matches', {
          eventId,
          matches,
          timestamp: new Date()
        });

        console.log(`🤖 AI networking matches generated for ${socket.user.username} in event ${eventId}`);
        
      } catch (error) {
        console.error('Error generating networking matches:', error);
        socket.emit('error', { message: 'Failed to generate networking matches' });
      }
    });

    // Handle networking connection requests
    socket.on('request_connection', async (data) => {
      try {
        const { targetUserId, eventId, message } = data;
        
        if (!targetUserId || !eventId) {
          socket.emit('error', { message: 'Target user ID and event ID are required' });
          return;
        }

        // Check if target user is online
        const targetSocketId = connectedUsers.get(targetUserId.toString());
        if (targetSocketId) {
          // Send connection request
          io.to(targetSocketId).emit('connection_request', {
            fromUserId: socket.userId,
            fromUsername: socket.user.username,
            fromFirstName: socket.user.firstName,
            fromLastName: socket.user.lastName,
            fromProfilePicture: socket.user.profilePicture,
            eventId,
            message: message || `Hi! I'd like to connect with you at this event.`,
            timestamp: new Date()
          });

          socket.emit('connection_request_sent', {
            targetUserId,
            timestamp: new Date()
          });

          console.log(`🔗 Connection request sent from ${socket.user.username} to user ${targetUserId}`);
        } else {
          socket.emit('error', { message: 'User is not currently online' });
        }
        
      } catch (error) {
        console.error('Error sending connection request:', error);
        socket.emit('error', { message: 'Failed to send connection request' });
      }
    });

    // Handle connection request responses
    socket.on('respond_to_connection', async (data) => {
      try {
        const { fromUserId, accepted, message } = data;
        
        const fromSocketId = connectedUsers.get(fromUserId.toString());
        if (fromSocketId) {
          io.to(fromSocketId).emit('connection_response', {
            fromUserId: socket.userId,
            fromUsername: socket.user.username,
            accepted,
            message: message || (accepted ? 'Great! Looking forward to connecting.' : 'Thanks for reaching out.'),
            timestamp: new Date()
          });

          if (accepted) {
            // Create connection record (this would be stored in a separate model)
            console.log(`✅ Connection established between ${socket.user.username} and user ${fromUserId}`);
          }
        }
        
      } catch (error) {
        console.error('Error responding to connection:', error);
        socket.emit('error', { message: 'Failed to respond to connection request' });
      }
    });

    // Handle typing indicators
    socket.on('typing_start', (data) => {
      const { sessionId } = data;
      if (sessionId) {
        socket.to(sessionId).emit('user_typing', {
          userId: socket.userId,
          username: socket.user.username,
          timestamp: new Date()
        });
      }
    });

    socket.on('typing_stop', (data) => {
      const { sessionId } = data;
      if (sessionId) {
        socket.to(sessionId).emit('user_stopped_typing', {
          userId: socket.userId,
          username: socket.user.username,
          timestamp: new Date()
        });
      }
    });

    // Handle user status updates
    socket.on('update_status', async (data) => {
      try {
        const { status, customMessage } = data;
        
        // Update user status in database
        await User.findByIdAndUpdate(socket.userId, {
          'stats.lastActive': new Date()
        });

        // Broadcast status update to relevant sessions
        const userSessionId = userSessions.get(socket.userId.toString());
        if (userSessionId) {
          socket.to(userSessionId).emit('user_status_update', {
            userId: socket.userId,
            username: socket.user.username,
            status,
            customMessage,
            timestamp: new Date()
          });
        }
        
      } catch (error) {
        console.error('Error updating user status:', error);
      }
    });

    // Handle disconnection
    socket.on('disconnect', async () => {
      try {
        console.log(`🔌 User disconnected: ${socket.user.username} (${socket.userId})`);
        
        // Remove from connected users
        connectedUsers.delete(socket.userId.toString());
        
        // Leave current session
        const currentSessionId = userSessions.get(socket.userId.toString());
        if (currentSessionId) {
          socket.leave(currentSessionId);
          
          // Remove from session participants
          if (sessionParticipants.has(currentSessionId)) {
            sessionParticipants.get(currentSessionId).delete(socket.userId.toString());
          }
          
          // Update session participant count
          const session = await Session.findById(currentSessionId);
          if (session) {
            await session.removeParticipant(socket.userId);
            
            // Notify others
            socket.to(currentSessionId).emit('user_left_session', {
              userId: socket.userId,
              username: socket.user.username,
              timestamp: new Date()
            });
          }
          
          userSessions.delete(socket.userId.toString());
        }
        
        // Update user status
        updateUserStatus(socket.userId, 'offline');
        
      } catch (error) {
        console.error('Error handling disconnect:', error);
      }
    });
  });

  // Helper function to update user status
  const updateUserStatus = async (userId, status) => {
    try {
      await User.findByIdAndUpdate(userId, {
        'stats.lastActive': new Date()
      });
    } catch (error) {
      console.error('Error updating user status:', error);
    }
  };

  // Helper function to analyze message with AI
  const analyzeMessageWithAI = async (message) => {
    try {
      // This would integrate with OpenAI's content moderation API
      // For now, return basic analysis
      return {
        sentiment: 'neutral',
        toxicity: 0.1,
        language: 'en',
        topics: [],
        intent: 'comment'
      };
    } catch (error) {
      console.error('AI analysis error:', error);
      return {
        sentiment: 'neutral',
        toxicity: 0.1,
        language: 'en',
        topics: [],
        intent: 'comment'
      };
    }
  };

  // Broadcast functions for external use
  const broadcastToSession = (sessionId, event, data) => {
    io.to(sessionId).emit(event, data);
  };

  const broadcastToUser = (userId, event, data) => {
    const socketId = connectedUsers.get(userId.toString());
    if (socketId) {
      io.to(socketId).emit(event, data);
    }
  };

  const getSessionParticipants = (sessionId) => {
    return sessionParticipants.get(sessionId) || new Set();
  };

  const getConnectedUsersCount = () => {
    return connectedUsers.size;
  };

  // Return utility functions
  return {
    broadcastToSession,
    broadcastToUser,
    getSessionParticipants,
    getConnectedUsersCount
  };
};

module.exports = { setupSocketHandlers };
