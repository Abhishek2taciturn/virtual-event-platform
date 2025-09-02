import axios from 'axios';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 errors (unauthorized)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      // Clear token and redirect to login
      localStorage.removeItem('token');
      window.location.href = '/login';
      return Promise.reject(error);
    }

    // Handle 403 errors (forbidden)
    if (error.response?.status === 403) {
      console.error('Access forbidden:', error.response.data);
    }

    // Handle 404 errors (not found)
    if (error.response?.status === 404) {
      console.error('Resource not found:', error.response.data);
    }

    // Handle 500 errors (server error)
    if (error.response?.status >= 500) {
      console.error('Server error:', error.response.data);
    }

    return Promise.reject(error);
  }
);

// API endpoints
export const endpoints = {
  // Auth
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
    profile: '/auth/profile',
    changePassword: '/auth/change-password',
    uploadPicture: '/auth/upload-picture',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
    logout: '/auth/logout',
  },

  // Events
  events: {
    list: '/events',
    create: '/events',
    get: (id) => `/events/${id}`,
    update: (id) => `/events/${id}`,
    delete: (id) => `/events/${id}`,
    search: '/events/search',
    categories: '/events/categories',
    upcoming: '/events/upcoming',
    featured: '/events/featured',
  },

  // Sessions
  sessions: {
    list: (eventId) => `/events/${eventId}/sessions`,
    create: (eventId) => `/events/${eventId}/sessions`,
    get: (eventId, sessionId) => `/events/${eventId}/sessions/${sessionId}`,
    update: (eventId, sessionId) => `/events/${eventId}/sessions/${sessionId}`,
    delete: (eventId, sessionId) => `/events/${eventId}/sessions/${sessionId}`,
    join: (eventId, sessionId) => `/events/${eventId}/sessions/${sessionId}/join`,
    leave: (eventId, sessionId) => `/events/${eventId}/sessions/${sessionId}/leave`,
    start: (eventId, sessionId) => `/events/${eventId}/sessions/${sessionId}/start`,
    end: (eventId, sessionId) => `/events/${eventId}/sessions/${sessionId}/end`,
  },

  // Users
  users: {
    list: '/users',
    get: (id) => `/users/${id}`,
    update: (id) => `/users/${id}`,
    delete: (id) => `/users/${id}`,
    search: '/users/search',
    profile: (id) => `/users/${id}/profile`,
    connections: (id) => `/users/${id}/connections`,
    events: (id) => `/users/${id}/events`,
  },

  // Chat
  chat: {
    messages: (sessionId) => `/chat/sessions/${sessionId}/messages`,
    send: (sessionId) => `/chat/sessions/${sessionId}/messages`,
    reactions: (messageId) => `/chat/messages/${messageId}/reactions`,
    moderate: (messageId) => `/chat/messages/${messageId}/moderate`,
  },

  // AI Networking
  ai: {
    matches: (eventId) => `/ai/events/${eventId}/matches`,
    recommendations: (eventId) => `/ai/events/${eventId}/recommendations`,
    insights: (eventId) => `/ai/events/${eventId}/insights`,
  },

  // Analytics
  analytics: {
    events: (eventId) => `/analytics/events/${eventId}`,
    sessions: (sessionId) => `/analytics/sessions/${sessionId}`,
    user: (userId) => `/analytics/users/${userId}`,
    platform: '/analytics/platform',
  },
};

// Helper functions for common API operations
export const apiHelpers = {
  // Get paginated results
  getPaginated: async (endpoint, params = {}) => {
    const response = await api.get(endpoint, { params });
    return response.data;
  },

  // Create resource
  create: async (endpoint, data) => {
    const response = await api.post(endpoint, data);
    return response.data;
  },

  // Update resource
  update: async (endpoint, data) => {
    const response = await api.put(endpoint, data);
    return response.data;
  },

  // Delete resource
  delete: async (endpoint) => {
    const response = await api.delete(endpoint);
    return response.data;
  },

  // Upload file
  upload: async (endpoint, formData, onUploadProgress) => {
    const response = await api.post(endpoint, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    });
    return response.data;
  },

  // Download file
  download: async (endpoint, filename) => {
    const response = await api.get(endpoint, {
      responseType: 'blob',
    });
    
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    
    return response.data;
  },
};

// Event-specific API functions
export const eventAPI = {
  // Get all events with filters
  getEvents: async (filters = {}) => {
    const response = await api.get(endpoints.events.list, { params: filters });
    return response.data;
  },

  // Get single event
  getEvent: async (id) => {
    const response = await api.get(endpoints.events.get(id));
    return response.data;
  },

  // Create event
  createEvent: async (eventData) => {
    const response = await api.post(endpoints.events.create, eventData);
    return response.data;
  },

  // Update event
  updateEvent: async (id, eventData) => {
    const response = await api.put(endpoints.events.update(id), eventData);
    return response.data;
  },

  // Delete event
  deleteEvent: async (id) => {
    const response = await api.delete(endpoints.events.delete(id));
    return response.data;
  },

  // Search events
  searchEvents: async (query, filters = {}) => {
    const response = await api.get(endpoints.events.search, {
      params: { q: query, ...filters }
    });
    return response.data;
  },

  // Get upcoming events
  getUpcomingEvents: async (limit = 10) => {
    const response = await api.get(endpoints.events.upcoming, {
      params: { limit }
    });
    return response.data;
  },

  // Get featured events
  getFeaturedEvents: async (limit = 6) => {
    const response = await api.get(endpoints.events.featured, {
      params: { limit }
    });
    return response.data;
  },
};

// Session-specific API functions
export const sessionAPI = {
  // Get sessions for an event
  getSessions: async (eventId) => {
    const response = await api.get(endpoints.sessions.list(eventId));
    return response.data;
  },

  // Get single session
  getSession: async (eventId, sessionId) => {
    const response = await api.get(endpoints.sessions.get(eventId, sessionId));
    return response.data;
  },

  // Create session
  createSession: async (eventId, sessionData) => {
    const response = await api.post(endpoints.sessions.create(eventId), sessionData);
    return response.data;
  },

  // Update session
  updateSession: async (eventId, sessionId, sessionData) => {
    const response = await api.put(endpoints.sessions.update(eventId, sessionId), sessionData);
    return response.data;
  },

  // Delete session
  deleteSession: async (eventId, sessionId) => {
    const response = await api.delete(endpoints.sessions.delete(eventId, sessionId));
    return response.data;
  },

  // Join session
  joinSession: async (eventId, sessionId) => {
    const response = await api.post(endpoints.sessions.join(eventId, sessionId));
    return response.data;
  },

  // Leave session
  leaveSession: async (eventId, sessionId) => {
    const response = await api.post(endpoints.sessions.leave(eventId, sessionId));
    return response.data;
  },

  // Start session
  startSession: async (eventId, sessionId) => {
    const response = await api.post(endpoints.sessions.start(eventId, sessionId));
    return response.data;
  },

  // End session
  endSession: async (eventId, sessionId) => {
    const response = await api.post(endpoints.sessions.end(eventId, sessionId));
    return response.data;
  },
};

// User-specific API functions
export const userAPI = {
  // Get user profile
  getUser: async (id) => {
    const response = await api.get(endpoints.users.get(id));
    return response.data;
  },

  // Update user profile
  updateUser: async (id, userData) => {
    const response = await api.put(endpoints.users.update(id), userData);
    return response.data;
  },

  // Search users
  searchUsers: async (query, filters = {}) => {
    const response = await api.get(endpoints.users.search, {
      params: { q: query, ...filters }
    });
    return response.data;
  },

  // Get user connections
  getUserConnections: async (id) => {
    const response = await api.get(endpoints.users.connections(id));
    return response.data;
  },

  // Get user events
  getUserEvents: async (id) => {
    const response = await api.get(endpoints.users.events(id));
    return response.data;
  },
};

// AI Networking API functions
export const aiAPI = {
  // Get networking matches
  getMatches: async (eventId, limit = 5) => {
    const response = await api.get(endpoints.ai.matches(eventId), {
      params: { limit }
    });
    return response.data;
  },

  // Get personalized recommendations
  getRecommendations: async (eventId) => {
    const response = await api.get(endpoints.ai.recommendations(eventId));
    return response.data;
  },

  // Get AI insights
  getInsights: async (eventId) => {
    const response = await api.get(endpoints.ai.insights(eventId));
    return response.data;
  },
};

// Chat API functions
export const chatAPI = {
  // Get chat messages
  getMessages: async (sessionId, limit = 50) => {
    const response = await api.get(endpoints.chat.messages(sessionId), {
      params: { limit }
    });
    return response.data;
  },

  // Send message
  sendMessage: async (sessionId, messageData) => {
    const response = await api.post(endpoints.chat.send(sessionId), messageData);
    return response.data;
  },

  // Add reaction to message
  addReaction: async (messageId, reactionData) => {
    const response = await api.post(endpoints.chat.reactions(messageId), reactionData);
    return response.data;
  },

  // Moderate message
  moderateMessage: async (messageId, moderationData) => {
    const response = await api.post(endpoints.chat.moderate(messageId), moderationData);
    return response.data;
  },
};

export default api;
