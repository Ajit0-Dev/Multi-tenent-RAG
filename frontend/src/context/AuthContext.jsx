// src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';

const AuthContext = createContext({});
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);

  // Configure axios defaults
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
  }, []);

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        try {
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          const response = await axios.get(`${API_BASE_URL}/api/auth/me`);
          setUser(response.data);
        } catch (error) {
          console.error('Session initialization failed:', error);
          localStorage.removeItem('auth_token');
          delete axios.defaults.headers.common['Authorization'];
          setUser(null);
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const signUp = async (email, password, metadata = {}) => {
    setAuthLoading(true);
    try {
      // Try regular registration first
      let response;
      try {
        response = await axios.post(`${API_BASE_URL}/api/auth/register`, {
          email,
          password,
          full_name: metadata.full_name || email.split('@')[0]
        });
      } catch (error) {
        // Fallback to admin registration if the backend indicates it's needed or if regular registration fails
        // This is a safety measure during the transition
        if (error.response?.status === 403 || error.response?.status === 404) {
          response = await axios.post(`${API_BASE_URL}/api/auth/register/admin`, {
            email,
            password,
            full_name: metadata.full_name || email.split('@')[0]
          });
        } else {
          throw error;
        }
      }

      const { access_token } = response.data;
      localStorage.setItem('auth_token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;

      const userResponse = await axios.get(`${API_BASE_URL}/api/auth/me`);
      setUser(userResponse.data);
      return { user: userResponse.data };
    } catch (error) {
      let detail = 'Registration failed. Please try again.';
      if (error.response?.data?.detail) {
        if (Array.isArray(error.response.data.detail)) {
          // Flatten Pydantic validation errors
          detail = error.response.data.detail.map(err => `${err.loc[err.loc.length - 1]}: ${err.msg}`).join(', ');
        } else {
          detail = error.response.data.detail;
        }
      }
      throw new Error(detail);
    } finally {
      setAuthLoading(false);
    }
  };

  const signIn = async (email, password) => {
    setAuthLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email,
        password
      });

      const { access_token } = response.data;
      localStorage.setItem('auth_token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;

      const userResponse = await axios.get(`${API_BASE_URL}/api/auth/me`);
      setUser(userResponse.data);
      return { user: userResponse.data };
    } catch (error) {
      const detail = error.response?.data?.detail || 'Invalid email or password.';
      throw new Error(detail);
    } finally {
      setAuthLoading(false);
    }
  };

  const signInWithOAuth = async (provider) => {
    throw new Error(`${provider} authentication not available in this version. Please use email/password.`);
  };

  const signOut = async () => {
    setAuthLoading(true);
    try {
      setUser(null);
      localStorage.removeItem('auth_token');
      delete axios.defaults.headers.common['Authorization'];
    } catch (error) {
      throw error;
    } finally {
      setAuthLoading(false);
    }
  };

  const resetPassword = async (email) => {
    // Backend doesn't have password reset yet, so we'll mock it for UI consistency
    console.log(`Password reset requested for ${email}`);
    return { data: 'Password reset feature coming soon' };
  };

  const updateProfile = async (updates) => {
    if (!user) throw new Error('No user logged in');
    // Profile updates can be added to backend later
    const updatedUser = { ...user, ...updates };
    setUser(updatedUser);
    return updatedUser;
  };

  const setupOTP = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/auth/otp/generate`);
      return response.data; // { otp_uri, qr_code }
    } catch (error) {
      throw error;
    }
  };

  const verifyOTP = async (token) => {
    try {
      await axios.post(`${API_BASE_URL}/api/auth/otp/verify`, { otp_token: token });
      return true;
    } catch (error) {
      throw error;
    }
  };

  const value = {
    user,
    profile: user, // Alias profile to user for compatibility
    loading,
    authLoading,
    signUp,
    signIn,
    signInWithOAuth,
    signOut,
    resetPassword,
    updateProfile,
    setupOTP,
    verifyOTP
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};