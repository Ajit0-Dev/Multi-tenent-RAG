// src/components/ui/Header.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import Icon from 'components/AppIcon';
import Avatar from './Avatar';

const Header = () => {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/authentication-login-register');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const getUserDisplayName = () => {
    if (profile?.full_name) return profile.full_name;
    if (user?.email) return user.email.split('@')[0];
    return 'User';
  };

  const getUserInitials = () => {
    const name = getUserDisplayName();
    if (name.includes(' ')) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-white border-b border-[#E2E8F0]" style={{ boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)' }}>
      <div className="px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Logo & Mobile Menu */}
          <div className="flex items-center gap-4">
            <button className="lg:hidden p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F8FAFC] transition-colors duration-250">
              <Icon name="Menu" size={20} />
            </button>

            <button
              onClick={() => navigate('/dashboard-home')}
              className="flex items-center gap-2.5 hover:opacity-80 transition-opacity duration-200 cursor-pointer"
              title="Go to Home"
            >
              <div className="w-9 h-9 bg-[#3B82F6] rounded-xl flex items-center justify-center shadow-sm">
                <Icon name="Zap" size={20} color="white" />
              </div>
              <span className="text-lg font-bold text-[#0F172A] hidden sm:block tracking-tight">
                DocuAI
              </span>
            </button>
          </div>

          {/* Center: Search (subtle) */}
          <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
            <div className="relative w-full">
              <Icon name="Search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                placeholder="Search documents, projects..."
                className="w-full h-10 pl-10 pr-4 text-sm bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#93C5FD] transition-all duration-250"
              />
            </div>
          </div>

          {/* Right: User Actions */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <button
              onClick={() => toggleTheme()}
              className="p-2.5 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl transition-all duration-250"
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              <Icon name={theme === 'light' ? 'Moon' : 'Sun'} size={18} />
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2.5 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl transition-all duration-250 relative"
              >
                <Icon name="Bell" size={18} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#EF4444] rounded-full ring-2 ring-white"></span>
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden z-50" style={{ boxShadow: '0 10px 40px rgba(15, 23, 42, 0.12)' }}>
                  <div className="px-5 py-4 border-b border-[#E2E8F0]">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Notifications</h3>
                  </div>
                  <div className="px-5 py-8 text-sm text-[#64748B] text-center">
                    No new notifications
                  </div>
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="w-px h-8 bg-[#E2E8F0] mx-1"></div>

            {/* User Menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2.5 p-1.5 pr-3 rounded-xl hover:bg-[#F8FAFC] transition-all duration-250"
              >
                <Avatar user={user || profile} size="md" showStatus={true} />
                <span className="hidden sm:block text-sm font-medium text-[#0F172A]">
                  {getUserDisplayName()}
                </span>
                <Icon name="ChevronDown" size={14} className="text-[#94A3B8]" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden z-50" style={{ boxShadow: '0 10px 40px rgba(15, 23, 42, 0.12)' }}>
                  <div className="p-2">
                    <div className="px-3 py-3">
                      <p className="text-sm font-semibold text-[#0F172A]">{getUserDisplayName()}</p>
                      <p className="text-xs text-[#64748B] truncate mt-0.5">{user?.email}</p>
                    </div>

                    <div className="border-t border-[#E2E8F0] my-1"></div>

                    <button
                      onClick={() => { setShowUserMenu(false); navigate('/profile'); }}
                      className="w-full px-3 py-2.5 text-left text-sm text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl transition-all duration-200 flex items-center gap-3"
                    >
                      <Icon name="User" size={16} />
                      <span>Profile</span>
                    </button>

                    <button
                      onClick={() => { setShowUserMenu(false); navigate('/settings'); }}
                      className="w-full px-3 py-2.5 text-left text-sm text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl transition-all duration-200 flex items-center gap-3"
                    >
                      <Icon name="Settings" size={16} />
                      <span>Settings</span>
                    </button>

                    <div className="border-t border-[#E2E8F0] my-1"></div>

                    <button
                      onClick={() => { setShowUserMenu(false); handleSignOut(); }}
                      className="w-full px-3 py-2.5 text-left text-sm text-[#EF4444] hover:bg-[#FEF2F2] rounded-xl transition-all duration-200 flex items-center gap-3"
                    >
                      <Icon name="LogOut" size={16} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Backdrop for menus */}
      {(showUserMenu || showNotifications) && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => {
            setShowUserMenu(false);
            setShowNotifications(false);
          }}
        />
      )}
    </header>
  );
};

export default Header;