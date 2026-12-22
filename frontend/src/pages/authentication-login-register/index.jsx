// src/pages/authentication-login-register/index.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Icon from 'components/AppIcon';

import LoginForm from './components/LoginForm';
import RegisterForm from './components/RegisterForm';
import ForgotPasswordForm from './components/ForgotPasswordForm';
import SocialAuth from './components/SocialAuth';

const AuthenticationLoginRegister = () => {
  const [activeTab, setActiveTab] = useState('login');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const navigate = useNavigate();
  const { user, loading, authLoading, signIn, signUp, signInWithOAuth, resetPassword } = useAuth();

  useEffect(() => {
    if (user && !loading) {
      navigate('/dashboard-home');
    }
  }, [user, loading, navigate]);

  const handleLogin = async (credentials) => {
    try {
      await signIn(credentials.email, credentials.password);
    } catch (error) {
      throw new Error(error.message || 'Failed to sign in. Please check your credentials.');
    }
  };

  const handleRegister = async (userData) => {
    try {
      await signUp(userData.email, userData.password, {
        full_name: userData.name
      });
    } catch (error) {
      throw new Error(error.message || 'Failed to create account. Please try again.');
    }
  };

  const handleForgotPassword = async (email) => {
    try {
      await resetPassword(email);
      setShowForgotPassword(false);
    } catch (error) {
      throw new Error(error.message || 'Failed to send reset email. Please try again.');
    }
  };

  const handleSocialAuth = async (provider) => {
    try {
      await signInWithOAuth(provider);
    } catch (error) {
      throw new Error(error.message || `Failed to sign in with ${provider}. Please try again.`);
    }
  };

  const mockCredentials = {
    demo: { email: 'test@docuai.com', password: 'TestUser123' },
    admin: { email: 'admin@docuai.com', password: 'AdminUser123' },
    user: { email: 'user@docuai.com', password: 'RegularUser123' }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#3B82F6] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-semibold text-[#94A3B8] uppercase tracking-widest">Connecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] relative overflow-hidden flex flex-col">
      {/* Background decorative blobs */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] pointer-events-none -z-10"
        style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)' }} />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] pointer-events-none -z-10"
        style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.06) 0%, transparent 70%)' }} />

      {/* Header */}
      <header className="px-8 py-8">
        <div className="max-w-md mx-auto flex items-center justify-center">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-[#3B82F6] rounded-xl flex items-center justify-center shadow-sm">
              <Icon name="Zap" size={20} className="text-white" />
            </div>
            <span className="text-xl font-bold text-[#0F172A] tracking-tight">
              DocuAI
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-start justify-center px-4 py-6">
        <div className="w-full max-w-[420px]">
          {/* Auth Card */}
          <div
            className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden relative"
            style={{ boxShadow: '0 10px 25px rgba(15, 23, 42, 0.05)' }}
          >
            {/* Loading Overlay */}
            {authLoading && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-2xl">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-8 h-8 border-2 border-[#3B82F6] border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-xs font-semibold text-[#94A3B8] uppercase tracking-widest">
                    {activeTab === 'login' ? 'Signing in...' : 'Creating account...'}
                  </p>
                </div>
              </div>
            )}

            {/* Card Header */}
            <div className="px-8 pt-10 pb-6 text-center">
              <h1 className="text-2xl font-bold text-[#0F172A] mb-2 tracking-tight">
                {showForgotPassword ? 'Reset Password' :
                  activeTab === 'login' ? 'Welcome Back' : 'Create Account'}
              </h1>
              <p className="text-sm text-[#64748B] leading-relaxed">
                {showForgotPassword ? 'Enter your email to receive a recovery link' :
                  activeTab === 'login' ? 'Sign in to access your AI workspace' : 'Start your document intelligence journey'}
              </p>
            </div>

            {/* Tab Navigation */}
            {!showForgotPassword && (
              <div className="px-8">
                <div className="flex bg-[#F1F5F9] rounded-xl p-1">
                  <button
                    onClick={() => setActiveTab('login')}
                    className={`flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg transition-all duration-250 ${activeTab === 'login'
                        ? 'bg-white text-[#3B82F6] shadow-sm'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => setActiveTab('register')}
                    className={`flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg transition-all duration-250 ${activeTab === 'register'
                        ? 'bg-white text-[#3B82F6] shadow-sm'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                  >
                    Sign Up
                  </button>
                </div>
              </div>
            )}

            {/* Form Content */}
            <div className="px-8 py-6">
              {showForgotPassword ? (
                <ForgotPasswordForm
                  onSubmit={handleForgotPassword}
                  onBack={() => setShowForgotPassword(false)}
                  isLoading={authLoading}
                />
              ) : activeTab === 'login' ? (
                <LoginForm
                  onSubmit={handleLogin}
                  onForgotPassword={() => setShowForgotPassword(true)}
                  isLoading={authLoading}
                  mockCredentials={mockCredentials}
                />
              ) : (
                <RegisterForm
                  onSubmit={handleRegister}
                  isLoading={authLoading}
                />
              )}

              {!showForgotPassword && (
                <SocialAuth
                  onSocialAuth={handleSocialAuth}
                  isLoading={authLoading}
                />
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 text-center">
            <p className="text-xs text-[#94A3B8]">
              © {new Date().getFullYear()} DocuAI. All rights reserved.
            </p>
            <div className="mt-2 flex items-center justify-center gap-4">
              <button className="text-xs text-[#94A3B8] hover:text-[#475569] transition-colors">
                Privacy Policy
              </button>
              <span className="text-[#E2E8F0]">•</span>
              <button className="text-xs text-[#94A3B8] hover:text-[#475569] transition-colors">
                Terms of Service
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuthenticationLoginRegister;