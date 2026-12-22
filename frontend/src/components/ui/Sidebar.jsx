import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../AppIcon';

const Sidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navigationItems = [
    {
      label: 'Dashboard',
      path: '/dashboard-home',
      icon: 'LayoutDashboard',
      description: 'Overview'
    },
    {
      label: 'Chat',
      path: '/chat-interface',
      icon: 'MessageCircle',
      description: 'AI conversations',
      badge: '3'
    },
    {
      label: 'Agents',
      path: '/agents',
      icon: 'Bot',
      description: 'Manage AI personas'
    },
    {
      label: 'Expertise',
      path: '/expertise-groups',
      icon: 'Users',
      description: 'Agent groups'
    },
    {
      label: 'Monitoring',
      path: '/agents/monitoring',
      icon: 'Activity',
      description: 'Live agent oversight'
    },

    {
      label: 'AI Config',
      path: '/ai-configuration',
      icon: 'Sliders',
      description: 'Model & API settings'
    },
    {
      label: 'Projects',
      path: '/document-management',
      icon: 'FolderOpen',
      description: 'File management'
    },
    {
      label: 'History',
      path: '/conversation-history',
      icon: 'Clock',
      description: 'Past sessions'
    },
    {
      label: 'Visitors',
      path: '/analytics',
      icon: 'TrendingUp',
      description: 'Real-time tracking'
    },

    {
      label: 'Voice',
      path: '/voice-settings-controls',
      icon: 'Mic',
      description: 'Audio settings'
    },
    {
      label: 'Security',
      path: '/security-settings',
      icon: 'Shield',
      description: 'Access control'
    },
  ];

  const handleNavigation = (path) => {
    navigate(path);
  };

  const isActive = (path) => location.pathname === path;

  return (
    <aside
      className={`fixed left-0 top-16 bottom-0 z-30 bg-white border-r border-[#E2E8F0] transition-all duration-300 ease-in-out ${isCollapsed ? 'w-[72px]' : 'w-[260px]'
        }`}
    >
      <div className="flex flex-col h-full">
        {/* Collapse Toggle */}
        <div className="flex items-center justify-between px-4 h-14 border-b border-[#F1F5F9]">
          {!isCollapsed && (
            <span className="text-xs font-semibold text-[#94A3B8] uppercase tracking-widest">Menu</span>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-2 text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F8FAFC] rounded-lg transition-all duration-200 ml-auto"
          >
            <Icon name={isCollapsed ? 'ChevronRight' : 'ChevronLeft'} size={16} />
          </button>
        </div>

        {/* Quick Action */}
        {!isCollapsed && (
          <div className="px-4 py-4">
            <button
              onClick={() => navigate('/chat-interface')}
              className="w-full flex items-center justify-center gap-2 h-10 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-xl transition-all duration-250 shadow-sm hover:shadow-[0_6px_18px_rgba(59,130,246,0.25)]"
            >
              <Icon name="Plus" size={16} />
              <span>New Chat</span>
            </button>
          </div>
        )}

        {isCollapsed && (
          <div className="px-3 py-4">
            <button
              onClick={() => navigate('/chat-interface')}
              className="w-full flex items-center justify-center h-10 w-10 mx-auto bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl transition-all duration-250 shadow-sm"
            >
              <Icon name="Plus" size={18} />
            </button>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto">
          <div className="space-y-1">
            {navigationItems.map((item) => (
              <button
                key={item.path}
                onClick={() => handleNavigation(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-250 group relative ${isActive(item.path)
                  ? 'bg-[#EFF6FF] text-[#3B82F6]'
                  : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                title={isCollapsed ? item.label : ''}
              >
                {/* Active indicator bar */}
                {isActive(item.path) && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 bg-[#3B82F6] rounded-r-full" />
                )}

                <div className={`flex-shrink-0 ${isCollapsed ? 'mx-auto' : ''}`}>
                  <Icon
                    name={item.icon}
                    size={20}
                    className={isActive(item.path) ? 'text-[#3B82F6]' : 'text-[#64748B] group-hover:text-[#0F172A]'}
                  />
                </div>

                {!isCollapsed && (
                  <>
                    <div className="flex flex-col items-start min-w-0 flex-1">
                      <span className="truncate">{item.label}</span>
                      <span className={`text-[11px] truncate ${isActive(item.path) ? 'text-[#3B82F6]/60' : 'text-[#94A3B8]'
                        }`}>
                        {item.description}
                      </span>
                    </div>

                    {item.badge && (
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#3B82F6] text-white rounded-full flex-shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </button>
            ))}
          </div>
        </nav>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-[#F1F5F9]">
          {!isCollapsed ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-[#F8FAFC] rounded-xl">
                <div className="w-8 h-8 bg-[#3B82F6] rounded-lg flex items-center justify-center flex-shrink-0">
                  <Icon name="Zap" size={16} color="white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#0F172A] truncate">AI Assistant</p>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-[#22C55E] rounded-full animate-pulse-gentle"></span>
                    <p className="text-[11px] text-[#64748B]">Online</p>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-[#94A3B8] text-center">DocuAI v2.1 • © 2025</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-9 h-9 bg-[#3B82F6] rounded-lg flex items-center justify-center">
                <Icon name="Zap" size={16} color="white" />
              </div>
              <span className="w-1.5 h-1.5 bg-[#22C55E] rounded-full animate-pulse-gentle"></span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;