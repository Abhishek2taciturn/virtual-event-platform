const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'Event ID is required']
  },
  title: {
    type: String,
    required: [true, 'Session title is required'],
    trim: true,
    maxlength: [200, 'Session title cannot exceed 200 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Session description cannot exceed 1000 characters']
  },
  type: {
    type: String,
    enum: ['keynote', 'panel', 'workshop', 'networking', 'breakout', 'q&a', 'other'],
    default: 'other'
  },
  startTime: {
    type: Date,
    required: [true, 'Session start time is required']
  },
  endTime: {
    type: Date,
    required: [true, 'Session end time is required']
  },
  duration: {
    type: Number, // in minutes
    required: [true, 'Session duration is required'],
    min: [1, 'Duration must be at least 1 minute']
  },
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Session host is required']
  },
  speakers: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: String,
    title: String,
    company: String,
    bio: String,
    image: String,
    role: { type: String, enum: ['speaker', 'moderator', 'panelist'] }
  }],
  status: {
    type: String,
    enum: ['scheduled', 'live', 'paused', 'ended', 'cancelled'],
    default: 'scheduled'
  },
  maxParticipants: {
    type: Number,
    default: 1000
  },
  currentParticipants: {
    type: Number,
    default: 0
  },
  participants: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    joinedAt: { type: Date, default: Date.now },
    leftAt: Date,
    totalTime: { type: Number, default: 0 }, // in seconds
    engagement: {
      chatMessages: { type: Number, default: 0 },
      questionsAsked: { type: Number, default: 0 },
      reactions: { type: Number, default: 0 }
    }
  }],
  recording: {
    enabled: { type: Boolean, default: false },
    url: String,
    duration: Number,
    quality: { type: String, enum: ['720p', '1080p', '4K'] }
  },
  streaming: {
    enabled: { type: Boolean, default: true },
    platform: { type: String, enum: ['integrated', 'youtube', 'vimeo', 'custom'] },
    streamKey: String,
    streamUrl: String,
    isLive: { type: Boolean, default: false }
  },
  chat: {
    enabled: { type: Boolean, default: true },
    moderation: { type: Boolean, default: false },
    slowMode: { type: Boolean, default: false },
    slowModeInterval: { type: Number, default: 5 }, // seconds
    messages: [{
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      message: String,
      timestamp: { type: Date, default: Date.now },
      type: { type: String, enum: ['text', 'question', 'reaction'], default: 'text' },
      isModerated: { type: Boolean, default: false }
    }]
  },
  qa: {
    enabled: { type: Boolean, default: true },
    questions: [{
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      question: String,
      timestamp: { type: Date, default: Date.now },
      isAnswered: { type: Boolean, default: false },
      answer: String,
      answeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      answeredAt: Date,
      upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      downvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
    }]
  },
  polls: [{
    question: String,
    options: [String],
    votes: [{
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      optionIndex: Number,
      timestamp: { type: Date, default: Date.now }
    }],
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    endsAt: Date
  }],
  networking: {
    enabled: { type: Boolean, default: true },
    breakoutRooms: [{
      name: String,
      maxParticipants: Number,
      currentParticipants: Number,
      participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      isActive: { type: Boolean, default: false }
    }],
    speedNetworking: {
      enabled: { type: Boolean, default: false },
      rounds: Number,
      roundDuration: Number, // in minutes
      participants: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        currentPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        roundNumber: Number,
        isActive: { type: Boolean, default: false }
      }]
    },
    aiMatching: {
      enabled: { type: Boolean, default: true },
      matches: [{
        user1: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        user2: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        matchScore: Number,
        reason: String,
        suggestedTime: Date,
        status: { type: String, enum: ['pending', 'accepted', 'rejected', 'completed'] }
      }]
    }
  },
  resources: [{
    name: String,
    type: { type: String, enum: ['document', 'video', 'link', 'presentation'] },
    url: String,
    description: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    uploadedAt: { type: Date, default: Date.now }
  }],
  analytics: {
    peakViewers: { type: Number, default: 0 },
    averageViewTime: { type: Number, default: 0 }, // in minutes
    totalChatMessages: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    satisfactionScore: { type: Number, default: 0 },
    networkingConnections: { type: Number, default: 0 }
  },
  settings: {
    allowScreenSharing: { type: Boolean, default: false },
    allowRecording: { type: Boolean, default: false },
    requireApproval: { type: Boolean, default: false },
    autoRecord: { type: Boolean, default: false }
  },
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for session progress
sessionSchema.virtual('progress').get(function() {
  if (this.status === 'ended') return 100;
  if (this.status === 'scheduled') return 0;
  
  const now = new Date();
  const total = this.endTime - this.startTime;
  const elapsed = now - this.startTime;
  
  return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
});

// Virtual for time remaining
sessionSchema.virtual('timeRemaining').get(function() {
  if (this.status === 'ended') return 0;
  
  const now = new Date();
  const remaining = this.endTime - now;
  
  return Math.max(0, Math.ceil(remaining / (1000 * 60))); // in minutes
});

// Virtual for is live
sessionSchema.virtual('isLive').get(function() {
  return this.status === 'live';
});

// Virtual for can join
sessionSchema.virtual('canJoin').get(function() {
  return this.status === 'live' && this.currentParticipants < this.maxParticipants;
});

// Indexes for better performance
sessionSchema.index({ eventId: 1, startTime: 1 });
sessionSchema.index({ status: 1, startTime: 1 });
sessionSchema.index({ host: 1, status: 1 });
sessionSchema.index({ 'networking.aiMatching.enabled': 1 });

// Method to add participant
sessionSchema.methods.addParticipant = function(userId) {
  if (this.currentParticipants >= this.maxParticipants) {
    throw new Error('Session is full');
  }
  
  const existingParticipant = this.participants.find(p => p.userId.toString() === userId.toString());
  if (existingParticipant) {
    existingParticipant.joinedAt = new Date();
    existingParticipant.leftAt = null;
  } else {
    this.participants.push({ userId });
    this.currentParticipants++;
  }
  
  return this.save();
};

// Method to remove participant
sessionSchema.methods.removeParticipant = function(userId) {
  const participant = this.participants.find(p => p.userId.toString() === userId.toString());
  if (participant) {
    participant.leftAt = new Date();
    if (participant.joinedAt) {
      participant.totalTime += (participant.leftAt - participant.joinedAt) / 1000;
    }
    this.currentParticipants = Math.max(0, this.currentParticipants - 1);
  }
  
  return this.save();
};

// Method to start session
sessionSchema.methods.startSession = function() {
  this.status = 'live';
  this.streaming.isLive = true;
  return this.save();
};

// Method to end session
sessionSchema.methods.endSession = function() {
  this.status = 'ended';
  this.streaming.isLive = false;
  
  // Calculate analytics
  this.analytics.peakViewers = Math.max(this.analytics.peakViewers, this.currentParticipants);
  this.analytics.totalChatMessages = this.chat.messages.length;
  this.analytics.totalQuestions = this.qa.questions.length;
  
  return this.save();
};

// Method to get AI networking matches
sessionSchema.methods.getAINetworkingMatches = function(userId, limit = 5) {
  return this.networking.aiMatching.matches
    .filter(match => 
      (match.user1.toString() === userId.toString() || match.user2.toString() === userId.toString()) &&
      match.status === 'pending'
    )
    .slice(0, limit);
};

module.exports = mongoose.model('Session', sessionSchema);
