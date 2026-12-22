import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from 'components/ui/Header';
import Sidebar from 'components/ui/Sidebar';
import Icon from 'components/AppIcon';
import { apiService } from 'services/apiService';
import { useAuth } from 'context/AuthContext';
import { motion } from 'framer-motion';

import RecentActivity from './components/RecentActivity';
import QuickStats from './components/QuickStats';
import LeadsDashboard from './components/LeadsDashboard';

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.35, ease: [0.4, 0, 0.2, 1] }
  })
};

const DashboardHome = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState({
    totalDocuments: 0,
    totalProjects: 0,
    activeProjects: 0,
    totalConversations: 0,
    averageResponseTime: "0.2s",
    successRate: "99.8%",
    documentsThisWeek: 12,
    conversationsThisWeek: 45
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const data = await apiService.getProjects();
      setProjects(data);

      let totalDocs = 0;
      data.forEach(p => {
        totalDocs += (p.documents?.length || 0);
      });

      setStats(prev => ({
        ...prev,
        totalDocuments: totalDocs,
        totalProjects: data.length,
        activeProjects: data.length,
        totalConversations: data.length * 3 + 12,
      }));
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  const handleStartNewChat = (projectId) => {
    navigate('/chat-interface', { state: { projectId } });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Header />
      <Sidebar />

      <main className="ml-[260px] pt-16 min-h-screen">
        <div className="max-w-[1200px] mx-auto px-8 py-10">

          {/* ── Hero Welcome Section ── */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
            className="mb-10 relative overflow-hidden rounded-2xl bg-white border border-[#E2E8F0] p-10 lg:p-12"
            style={{ boxShadow: '0 10px 25px rgba(15, 23, 42, 0.05)' }}
          >
            {/* Decorative blobs */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-[#3B82F6]/5 rounded-full blur-[100px] -translate-y-1/3 translate-x-1/4 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#3B82F6]/5 rounded-full blur-[80px] translate-y-1/3 -translate-x-1/4 pointer-events-none" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-xl">
                <motion.div custom={0} variants={fadeInUp} className="flex items-center gap-2 mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-[#3B82F6] bg-[#EFF6FF] rounded-full">
                    <span className="w-1.5 h-1.5 bg-[#22C55E] rounded-full animate-pulse-gentle"></span>
                    AI Workspace Active
                  </span>
                </motion.div>

                <motion.h1
                  custom={1}
                  variants={fadeInUp}
                  className="text-[2.75rem] font-bold text-[#0F172A] leading-[1.1] tracking-tight mb-4"
                >
                  Welcome back,{' '}
                  <span className="text-[#3B82F6]">{user?.full_name || 'Innovator'}</span>
                </motion.h1>

                <motion.p custom={2} variants={fadeInUp} className="text-lg text-[#475569] leading-relaxed mb-8 max-w-md">
                  Your workspace has <span className="font-semibold text-[#0F172A]">{stats.totalDocuments} documents</span> indexed across <span className="font-semibold text-[#0F172A]">{stats.totalProjects} projects</span>.
                </motion.p>

                <motion.div custom={3} variants={fadeInUp} className="flex flex-wrap gap-3">
                  <button
                    onClick={() => navigate('/chat-interface')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-[15px] font-semibold rounded-xl transition-all duration-250 hover:scale-[1.02]"
                    style={{ boxShadow: '0 6px 18px rgba(59, 130, 246, 0.25)' }}
                  >
                    <Icon name="MessageSquare" size={18} />
                    <span>Start New Chat</span>
                  </button>
                  <button
                    onClick={() => navigate('/document-management')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-transparent border border-[#CBD5E1] text-[#0F172A] text-[15px] font-semibold rounded-xl hover:border-[#3B82F6] hover:text-[#3B82F6] hover:bg-[#EFF6FF] transition-all duration-250"
                  >
                    <Icon name="Plus" size={18} />
                    <span>Create Project</span>
                  </button>
                </motion.div>
              </div>

              {/* Hero visual */}
              <motion.div custom={4} variants={fadeInUp} className="hidden lg:flex flex-shrink-0">
                <div className="relative">
                  <div className="w-40 h-40 bg-[#EFF6FF] border border-[#DBEAFE] rounded-3xl flex items-center justify-center">
                    <Icon name="Cpu" size={64} className="text-[#3B82F6]" />
                  </div>
                  {/* Small floating badges */}
                  <div className="absolute -top-3 -right-3 w-10 h-10 bg-white border border-[#E2E8F0] rounded-xl flex items-center justify-center shadow-card">
                    <Icon name="Sparkles" size={18} className="text-[#F59E0B]" />
                  </div>
                  <div className="absolute -bottom-3 -left-3 w-10 h-10 bg-white border border-[#E2E8F0] rounded-xl flex items-center justify-center shadow-card">
                    <Icon name="Shield" size={18} className="text-[#22C55E]" />
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>

          {/* ── Metrics Row ── */}
          <motion.div
            initial="hidden"
            animate="visible"
            className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-10"
          >
            {[
              { label: 'Documents', value: stats.totalDocuments, change: `+${stats.documentsThisWeek}`, icon: 'FileText', positive: true },
              { label: 'Projects', value: stats.totalProjects, change: `${stats.activeProjects} active`, icon: 'Folder', positive: true },
              { label: 'Conversations', value: stats.totalConversations, change: `+${stats.conversationsThisWeek}`, icon: 'MessageCircle', positive: true },
              { label: 'Success Rate', value: stats.successRate, change: 'Excellent', icon: 'TrendingUp', positive: true },
            ].map((metric, i) => (
              <motion.div
                key={i}
                custom={i}
                variants={fadeInUp}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-5 transition-all duration-300 hover:-translate-y-[3px] hover:shadow-[0_20px_40px_rgba(15,23,42,0.08)] hover:border-[#93C5FD] group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 bg-[#EFF6FF] rounded-xl flex items-center justify-center group-hover:bg-[#3B82F6] transition-colors duration-300">
                    <Icon name={metric.icon} size={20} className="text-[#3B82F6] group-hover:text-white transition-colors duration-300" />
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${metric.positive ? 'text-[#22C55E] bg-[#F0FDF4]' : 'text-[#EF4444] bg-[#FEF2F2]'}`}>
                    {metric.change}
                  </span>
                </div>
                <p className="text-2xl font-bold text-[#0F172A] mb-1">{metric.value}</p>
                <p className="text-sm text-[#64748B]">{metric.label}</p>
              </motion.div>
            ))}
          </motion.div>

          {/* ── Main Grid: Content + Sidebar ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            {/* Left: Projects + Quick Actions */}
            <div className="xl:col-span-2 space-y-8">

              {/* Quick Action Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {[
                  { label: 'Documents', sub: 'Manage & Upload', icon: 'FileText', path: '/document-management' },
                  { label: 'History', sub: 'Review Sessions', icon: 'Clock', path: '/conversation-history' },
                  { label: 'Settings', sub: 'Preferences', icon: 'Settings', path: '/settings' },
                ].map((action, i) => (
                  <motion.div
                    key={i}
                    custom={i}
                    initial="hidden"
                    animate="visible"
                    variants={fadeInUp}
                    onClick={() => navigate(action.path)}
                    className="bg-white border border-[#E2E8F0] rounded-2xl p-5 cursor-pointer transition-all duration-300 hover:-translate-y-[3px] hover:shadow-[0_20px_40px_rgba(15,23,42,0.08)] hover:border-[#93C5FD] group"
                  >
                    <div className="w-11 h-11 bg-[#EFF6FF] rounded-xl flex items-center justify-center mb-4 group-hover:bg-[#3B82F6] transition-colors duration-300">
                      <Icon name={action.icon} size={22} className="text-[#3B82F6] group-hover:text-white transition-colors duration-300" />
                    </div>
                    <h3 className="text-base font-semibold text-[#0F172A] mb-0.5">{action.label}</h3>
                    <p className="text-sm text-[#64748B]">{action.sub}</p>
                  </motion.div>
                ))}
              </div>

              {/* Leads Dashboard */}
              <LeadsDashboard />

              {/* Projects List */}
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-7" style={{ boxShadow: '0 10px 25px rgba(15, 23, 42, 0.05)' }}>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
                    Recent Projects
                  </h2>
                  <button
                    onClick={() => navigate('/document-management')}
                    className="text-sm font-semibold text-[#3B82F6] hover:text-[#2563EB] transition-colors"
                  >
                    View All →
                  </button>
                </div>

                <div className="space-y-3">
                  {projects.slice(0, 4).map((project, i) => (
                    <motion.div
                      key={project.id}
                      custom={i}
                      initial="hidden"
                      animate="visible"
                      variants={fadeInUp}
                      onClick={() => handleStartNewChat(project.id)}
                      className="flex items-center gap-4 p-4 rounded-xl border border-transparent hover:border-[#93C5FD] hover:bg-[#F8FAFC] transition-all duration-250 cursor-pointer group"
                    >
                      <div className="w-11 h-11 bg-[#EFF6FF] rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-[#3B82F6] transition-colors duration-300">
                        <Icon name="Folder" size={20} className="text-[#3B82F6] group-hover:text-white transition-colors duration-300" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-[#0F172A] truncate group-hover:text-[#3B82F6] transition-colors">
                          {project.name}
                        </h3>
                        <p className="text-xs text-[#64748B] truncate mt-0.5">
                          {project.description || 'No description'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#475569] bg-[#F1F5F9] rounded-lg">
                          <Icon name="FileText" size={12} />
                          {project.documents?.length || 0}
                        </span>
                        <Icon name="ChevronRight" size={16} className="text-[#94A3B8] group-hover:text-[#3B82F6] transition-colors" />
                      </div>
                    </motion.div>
                  ))}

                  {projects.length === 0 && (
                    <div className="text-center py-12">
                      <div className="w-14 h-14 bg-[#EFF6FF] rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Icon name="FolderPlus" size={24} className="text-[#3B82F6]" />
                      </div>
                      <p className="text-sm font-medium text-[#475569] mb-1">No projects yet</p>
                      <p className="text-xs text-[#94A3B8]">Create your first project to get started</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Sidebar: Stats + Activity */}
            <div className="space-y-6">
              <QuickStats stats={stats} />
              <RecentActivity />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardHome;