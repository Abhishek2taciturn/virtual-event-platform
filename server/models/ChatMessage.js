const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Session',
    required: [true, 'Session ID is required']
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'Event ID is required']
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  message: {
    type: String,
    required: [true, 'Message content is required'],
    maxlength: [1000, 'Message cannot exceed 1000 characters'],
    trim: true
  },
  messageType: {
    type: String,
    enum: ['text', 'question', 'answer', 'reaction', 'system', 'moderator'],
    default: 'text'
  },
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChatMessage'
  },
  mentions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  attachments: [{
    type: { type: String, enum: ['image', 'file', 'link'] },
    url: String,
    filename: String,
    size: Number,
    mimeType: String
  }],
  reactions: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    emoji: String,
    timestamp: { type: Date, default: Date.now }
  }],
  moderation: {
    isModerated: { type: Boolean, default: false },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    moderatedAt: Date,
    reason: String,
    action: { type: String, enum: ['hidden', 'deleted', 'flagged'] }
  },
  aiAnalysis: {
    sentiment: { type: String, enum: ['positive', 'negative', 'neutral'] },
    toxicity: { type: Number, min: 0, max: 1 }, // 0 = safe, 1 = toxic
    language: String,
    topics: [String],
    intent: { type: String, enum: ['question', 'comment', 'complaint', 'suggestion', 'other'] }
  },
  engagement: {
    views: { type: Number, default: 0 },
    replies: { type: Number, default: 0 },
    shares: { type: Number, default: 0 }
  },
  metadata: {
    userAgent: String,
    ipAddress: String,
    location: String,
    deviceType: { type: String, enum: ['desktop', 'mobile', 'tablet'] }
  },
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: Date,
  editHistory: [{
    message: String,
    editedAt: Date
  }],
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for message age
chatMessageSchema.virtual('age').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'Just now';
});

// Virtual for is recent
chatMessageSchema.virtual('isRecent').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  return diff < (1000 * 60 * 5); // 5 minutes
});

// Virtual for can edit
chatMessageSchema.virtual('canEdit').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  return diff < (1000 * 60 * 15); // 15 minutes
});

// Virtual for can delete
chatMessageSchema.virtual('canDelete').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  return diff < (1000 * 60 * 60); // 1 hour
});

// Indexes for better performance
chatMessageSchema.index({ sessionId: 1, createdAt: -1 });
chatMessageSchema.index({ eventId: 1, createdAt: -1 });
chatMessageSchema.index({ userId: 1, createdAt: -1 });
chatMessageSchema.index({ 'moderation.isModerated': 1 });
chatMessageSchema.index({ 'aiAnalysis.toxicity': 1 });

// Text search index
chatMessageSchema.index({
  message: 'text'
});

// Method to add reaction
chatMessageSchema.methods.addReaction = function(userId, emoji) {
  const existingReaction = this.reactions.find(r => r.userId.toString() === userId.toString());
  if (existingReaction) {
    existingReaction.emoji = emoji;
    existingReaction.timestamp = new Date();
  } else {
    this.reactions.push({ userId, emoji });
  }
  return this.save();
};

// Method to remove reaction
chatMessageSchema.methods.removeReaction = function(userId) {
  this.reactions = this.reactions.filter(r => r.userId.toString() !== userId.toString());
  return this.save();
};

// Method to edit message
chatMessageSchema.methods.editMessage = function(newMessage, userId) {
  if (!this.canEdit) {
    throw new Error('Message can no longer be edited');
  }
  
  // Store edit history
  this.editHistory.push({
    message: this.message,
    editedAt: new Date()
  });
  
  this.message = newMessage;
  this.isEdited = true;
  this.editedAt = new Date();
  
  return this.save();
};

// Method to moderate message
chatMessageSchema.methods.moderate = function(moderatorId, action, reason) {
  this.moderation = {
    isModerated: true,
    moderatedBy: moderatorId,
    moderatedAt: new Date(),
    reason,
    action
  };
  
  if (action === 'deleted') {
    this.isDeleted = true;
    this.deletedAt = new Date();
    this.deletedBy = moderatorId;
  }
  
  return this.save();
};

// Method to get reply thread
chatMessageSchema.methods.getReplyThread = function() {
  return this.model('ChatMessage').find({
    replyTo: this._id,
    isDeleted: false
  }).sort({ createdAt: 1 });
};

// Static method to get recent messages
chatMessageSchema.statics.getRecentMessages = function(sessionId, limit = 50) {
  return this.find({
    sessionId,
    isDeleted: false,
    'moderation.action': { $ne: 'deleted' }
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('userId', 'firstName lastName username profilePicture')
  .populate('replyTo', 'message userId')
  .populate('mentions', 'firstName lastName username');
};

// Static method to search messages
chatMessageSchema.statics.searchMessages = function(sessionId, query, limit = 20) {
  return this.find({
    sessionId,
    message: { $regex: query, $options: 'i' },
    isDeleted: false,
    'moderation.action': { $ne: 'deleted' }
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('userId', 'firstName lastName username profilePicture');
};

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
