const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Event title is required'],
    trim: true,
    maxlength: [200, 'Event title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Event description is required'],
    maxlength: [2000, 'Event description cannot exceed 2000 characters']
  },
  shortDescription: {
    type: String,
    maxlength: [300, 'Short description cannot exceed 300 characters']
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Event organizer is required']
  },
  coOrganizers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  category: {
    type: String,
    required: [true, 'Event category is required'],
    enum: [
      'Technology', 'Business', 'Healthcare', 'Education', 'Finance',
      'Marketing', 'Design', 'Science', 'Arts', 'Sports', 'Other'
    ]
  },
  tags: [{
    type: String,
    maxlength: [50, 'Tag cannot exceed 50 characters']
  }],
  startDate: {
    type: Date,
    required: [true, 'Event start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'Event end date is required']
  },
  timezone: {
    type: String,
    default: 'UTC'
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'active', 'completed', 'cancelled'],
    default: 'draft'
  },
  visibility: {
    type: String,
    enum: ['public', 'private', 'invite-only'],
    default: 'public'
  },
  maxAttendees: {
    type: Number,
    min: [1, 'Maximum attendees must be at least 1'],
    default: 1000
  },
  currentAttendees: {
    type: Number,
    default: 0
  },
  registrationDeadline: {
    type: Date
  },
  isFree: {
    type: Boolean,
    default: true
  },
  ticketPrice: {
    type: Number,
    min: [0, 'Ticket price cannot be negative'],
    default: 0
  },
  currency: {
    type: String,
    default: 'USD'
  },
  coverImage: {
    type: String,
    default: ''
  },
  bannerImage: {
    type: String,
    default: ''
  },
  gallery: [{
    type: String
  }],
  location: {
    type: String,
    default: 'Virtual'
  },
  platform: {
    type: String,
    enum: ['zoom', 'teams', 'webex', 'custom', 'integrated'],
    default: 'integrated'
  },
  meetingLink: {
    type: String
  },
  meetingPassword: {
    type: String
  },
  agenda: [{
    time: String,
    title: String,
    description: String,
    speaker: {
      name: String,
      title: String,
      company: String,
      bio: String,
      image: String
    },
    duration: Number // in minutes
  }],
  speakers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  sponsors: [{
    name: String,
    logo: String,
    website: String,
    description: String,
    tier: {
      type: String,
      enum: ['platinum', 'gold', 'silver', 'bronze']
    }
  }],
  networkingFeatures: {
    enabled: { type: Boolean, default: true },
    aiMatching: { type: Boolean, default: true },
    speedNetworking: { type: Boolean, default: false },
    breakoutRooms: { type: Boolean, default: false },
    networkingSessions: [{
      title: String,
      description: String,
      startTime: Date,
      endTime: Date,
      maxParticipants: Number,
      currentParticipants: Number
    }]
  },
  aiNetworking: {
    matchingAlgorithm: {
      type: String,
      enum: ['interests', 'skills', 'company', 'location', 'hybrid'],
      default: 'hybrid'
    },
    matchingPreferences: {
      minCommonInterests: { type: Number, default: 1 },
      maxDistance: { type: Number, default: 1000 }, // km
      preferredMeetingDuration: { type: Number, default: 15 } // minutes
    },
    aiSuggestions: [{
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      matchScore: Number,
      reason: String,
      suggestedTime: Date
    }]
  },
  engagement: {
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    shares: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    registrations: { type: Number, default: 0 }
  },
  analytics: {
    totalSessions: { type: Number, default: 0 },
    totalAttendees: { type: Number, default: 0 },
    averageSessionDuration: { type: Number, default: 0 },
    networkingConnections: { type: Number, default: 0 },
    satisfactionScore: { type: Number, default: 0 }
  },
  settings: {
    allowChat: { type: Boolean, default: true },
    allowQandA: { type: Boolean, default: true },
    allowScreenSharing: { type: Boolean, default: false },
    recordSessions: { type: Boolean, default: false },
    requireRegistration: { type: Boolean, default: true },
    autoApproveRegistrations: { type: Boolean, default: true }
  },
  customFields: [{
    name: String,
    type: { type: String, enum: ['text', 'number', 'select', 'checkbox'] },
    required: Boolean,
    options: [String] // for select type
  }],
  notifications: {
    reminder24h: { type: Boolean, default: true },
    reminder1h: { type: Boolean, default: true },
    followUp: { type: Boolean, default: true }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for event duration
eventSchema.virtual('duration').get(function() {
  if (this.startDate && this.endDate) {
    return Math.ceil((this.endDate - this.startDate) / (1000 * 60 * 60 * 24));
  }
  return 0;
});

// Virtual for registration status
eventSchema.virtual('isRegistrationOpen').get(function() {
  if (!this.registrationDeadline) return true;
  return new Date() < this.registrationDeadline;
});

// Virtual for event status
eventSchema.virtual('isUpcoming').get(function() {
  return this.startDate > new Date();
});

// Virtual for event status
eventSchema.virtual('isLive').get(function() {
  const now = new Date();
  return this.startDate <= now && this.endDate >= now;
});

// Virtual for available spots
eventSchema.virtual('availableSpots').get(function() {
  return Math.max(0, this.maxAttendees - this.currentAttendees);
});

// Indexes for better performance
eventSchema.index({ startDate: 1, status: 1 });
eventSchema.index({ category: 1, status: 1 });
eventSchema.index({ organizer: 1, status: 1 });
eventSchema.index({ tags: 1 });
eventSchema.index({ 'networkingFeatures.enabled': 1, 'aiNetworking.matchingAlgorithm': 1 });

// Text search index
eventSchema.index({
  title: 'text',
  description: 'text',
  tags: 'text',
  category: 'text'
});

// Method to check if user can register
eventSchema.methods.canUserRegister = function(userId) {
  if (this.status !== 'published' && this.status !== 'active') return false;
  if (!this.isRegistrationOpen) return false;
  if (this.currentAttendees >= this.maxAttendees) return false;
  return true;
};

// Method to update attendee count
eventSchema.methods.updateAttendeeCount = function() {
  return this.model('EventRegistration').countDocuments({ eventId: this._id, status: 'confirmed' });
};

// Method to get AI networking suggestions
eventSchema.methods.getAINetworkingSuggestions = function(userId, limit = 5) {
  // This would integrate with AI service for actual matching
  return this.aiNetworking.aiSuggestions.slice(0, limit);
};

module.exports = mongoose.model('Event', eventSchema);
