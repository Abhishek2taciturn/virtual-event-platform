const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Get user from the token
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'User not found'
        });
      }

      if (!req.user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Account is deactivated'
        });
      }

      next();
    } catch (error) {
      console.error('Token verification error:', error);
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed'
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token'
    });
  }
};

// Grant access to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized, no user'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user.role} is not authorized to access this route`
      });
    }

    next();
  };
};

// Optional authentication - doesn't fail if no token
const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
    }
    
    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};

// Check if user owns resource or is admin
const checkOwnership = (modelName) => {
  return async (req, res, next) => {
    try {
      const resource = await require(`../models/${modelName}`).findById(req.params.id);
      
      if (!resource) {
        return res.status(404).json({
          success: false,
          message: 'Resource not found'
        });
      }

      // Allow if user is admin
      if (req.user.role === 'admin') {
        return next();
      }

      // Check ownership
      const ownerField = modelName === 'User' ? '_id' : 'userId';
      if (resource[ownerField].toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to access this resource'
        });
      }

      next();
    } catch (error) {
      console.error('Ownership check error:', error);
      return res.status(500).json({
        success: false,
        message: 'Server error'
      });
    }
  };
};

// Rate limiting for authentication attempts
const authRateLimit = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false
};

// Validate user permissions for events
const checkEventAccess = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    
    if (!eventId) {
      return res.status(400).json({
        success: false,
        message: 'Event ID is required'
      });
    }

    const Event = require('../models/Event');
    const event = await Event.findById(eventId);
    
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Allow if user is admin
    if (req.user.role === 'admin') {
      req.event = event;
      return next();
    }

    // Allow if user is organizer
    if (event.organizer.toString() === req.user._id.toString()) {
      req.event = event;
      return next();
    }

    // Allow if user is co-organizer
    if (event.coOrganizers.some(co => co.toString() === req.user._id.toString())) {
      req.event = event;
      return next();
    }

    // Check if event is public or user has been invited
    if (event.visibility === 'public') {
      req.event = event;
      return next();
    }

    // For private events, check if user has access
    // This would integrate with an invitation system
    // For now, we'll deny access
    return res.status(403).json({
      success: false,
      message: 'You do not have access to this event'
    });

  } catch (error) {
    console.error('Event access check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Check if user can access session
const checkSessionAccess = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    
    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID is required'
      });
    }

    const Session = require('../models/Session');
    const session = await Session.findById(sessionId).populate('eventId');
    
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    // Check event access first
    req.event = session.eventId;
    req.session = session;
    
    // Allow if user is admin
    if (req.user.role === 'admin') {
      return next();
    }

    // Allow if user is session host
    if (session.host.toString() === req.user._id.toString()) {
      return next();
    }

    // Allow if user is event organizer
    if (session.eventId.organizer.toString() === req.user._id.toString()) {
      return next();
    }

    // Check if session is part of a public event
    if (session.eventId.visibility === 'public') {
      return next();
    }

    // For private sessions, additional checks would be needed
    return res.status(403).json({
      success: false,
      message: 'You do not have access to this session'
    });

  } catch (error) {
    console.error('Session access check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

module.exports = {
  protect,
  authorize,
  optionalAuth,
  checkOwnership,
  authRateLimit,
  checkEventAccess,
  checkSessionAccess
};
