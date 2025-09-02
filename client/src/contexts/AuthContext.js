import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { useQuery, useQueryClient } from 'react-query';
import api from '../services/api';
import toast from 'react-hot-toast';

// Action types
const AUTH_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_USER: 'SET_USER',
  SET_ERROR: 'SET_ERROR',
  LOGOUT: 'LOGOUT',
  UPDATE_USER: 'UPDATE_USER'
};

// Initial state
const initialState = {
  user: null,
  loading: true,
  error: null,
  isAuthenticated: false
};

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.SET_LOADING:
      return {
        ...state,
        loading: action.payload
      };
    case AUTH_ACTIONS.SET_USER:
      return {
        ...state,
        user: action.payload,
        isAuthenticated: !!action.payload,
        loading: false,
        error: null
      };
    case AUTH_ACTIONS.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        loading: false
      };
    case AUTH_ACTIONS.LOGOUT:
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        loading: false,
        error: null
      };
    case AUTH_ACTIONS.UPDATE_USER:
      return {
        ...state,
        user: { ...state.user, ...action.payload }
      };
    default:
      return state;
  }
};

// Create context
const AuthContext = createContext();

// Auth Provider Component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const queryClient = useQueryClient();

  // Check if user is already logged in
  const { data: user, isLoading, error } = useQuery(
    'user',
    () => api.get('/auth/me').then(res => res.data.data),
    {
      retry: false,
      refetchOnWindowFocus: false,
      enabled: !!localStorage.getItem('token'),
      onError: () => {
        // Clear invalid token
        localStorage.removeItem('token');
        dispatch({ type: AUTH_ACTIONS.LOGOUT });
      }
    }
  );

  // Set user when data is loaded
  useEffect(() => {
    if (user && !isLoading) {
      dispatch({ type: AUTH_ACTIONS.SET_USER, payload: user });
    } else if (error && !isLoading) {
      dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: error.message });
    }
  }, [user, isLoading, error]);

  // Login function
  const login = async (email, password) => {
    try {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: true });
      
      const response = await api.post('/auth/login', { email, password });
      const { data } = response.data;
      
      // Store token
      localStorage.setItem('token', data.token);
      
      // Set user
      dispatch({ type: AUTH_ACTIONS.SET_USER, payload: data });
      
      // Invalidate and refetch user data
      queryClient.invalidateQueries('user');
      
      toast.success('Login successful!');
      return { success: true, data };
      
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: message });
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: true });
      
      const response = await api.post('/auth/register', userData);
      const { data } = response.data;
      
      // Store token
      localStorage.setItem('token', data.token);
      
      // Set user
      dispatch({ type: AUTH_ACTIONS.SET_USER, payload: data });
      
      toast.success('Registration successful! Welcome to Virtual Event Platform!');
      return { success: true, data };
      
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed';
      dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: message });
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Logout function
  const logout = async () => {
    try {
      // Call logout API if user is authenticated
      if (state.isAuthenticated) {
        await api.post('/auth/logout');
      }
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      // Clear local storage
      localStorage.removeItem('token');
      
      // Clear user state
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
      
      // Clear all queries
      queryClient.clear();
      
      toast.success('Logged out successfully');
    }
  };

  // Update user profile
  const updateProfile = async (profileData) => {
    try {
      const response = await api.put('/auth/profile', profileData);
      const { data } = response.data;
      
      // Update user state
      dispatch({ type: AUTH_ACTIONS.UPDATE_USER, payload: data });
      
      // Update user query
      queryClient.setQueryData('user', data);
      
      toast.success('Profile updated successfully!');
      return { success: true, data };
      
    } catch (error) {
      const message = error.response?.data?.message || 'Profile update failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Change password
  const changePassword = async (currentPassword, newPassword) => {
    try {
      const response = await api.put('/auth/change-password', {
        currentPassword,
        newPassword
      });
      
      toast.success('Password changed successfully!');
      return { success: true };
      
    } catch (error) {
      const message = error.response?.data?.message || 'Password change failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Upload profile picture
  const uploadProfilePicture = async (profilePictureUrl) => {
    try {
      const response = await api.post('/auth/upload-picture', { profilePictureUrl });
      const { data } = response.data;
      
      // Update user state
      dispatch({ type: AUTH_ACTIONS.UPDATE_USER, payload: { profilePicture: data.profilePicture } });
      
      // Update user query
      queryClient.setQueryData('user', (oldData) => ({
        ...oldData,
        profilePicture: data.profilePicture
      }));
      
      toast.success('Profile picture updated successfully!');
      return { success: true, data };
      
    } catch (error) {
      const message = error.response?.data?.message || 'Profile picture upload failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Forgot password
  const forgotPassword = async (email) => {
    try {
      const response = await api.post('/auth/forgot-password', { email });
      
      toast.success('Password reset email sent! Check your inbox.');
      return { success: true };
      
    } catch (error) {
      const message = error.response?.data?.message || 'Password reset request failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Reset password
  const resetPassword = async (resetToken, newPassword) => {
    try {
      const response = await api.post('/auth/reset-password', { resetToken, newPassword });
      
      toast.success('Password reset successfully! You can now login with your new password.');
      return { success: true };
      
    } catch (error) {
      const message = error.response?.data?.message || 'Password reset failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  // Check if user has specific role
  const hasRole = (role) => {
    return state.user?.role === role;
  };

  // Check if user is admin
  const isAdmin = () => hasRole('admin');

  // Check if user is organizer
  const isOrganizer = () => hasRole('organizer') || isAdmin();

  // Get user's profile completion percentage
  const getProfileCompletion = () => {
    return state.user?.profileCompletion || 0;
  };

  // Check if profile is complete
  const isProfileComplete = () => {
    return getProfileCompletion() >= 80;
  };

  const value = {
    // State
    user: state.user,
    loading: state.loading,
    error: state.error,
    isAuthenticated: state.isAuthenticated,
    
    // Actions
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    uploadProfilePicture,
    forgotPassword,
    resetPassword,
    
    // Utilities
    hasRole,
    isAdmin,
    isOrganizer,
    getProfileCompletion,
    isProfileComplete
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
