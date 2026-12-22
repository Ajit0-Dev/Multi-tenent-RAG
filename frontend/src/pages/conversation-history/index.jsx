import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from 'components/AppIcon';

import Header from 'components/ui/Header';
import Sidebar from 'components/ui/Sidebar';
import ProjectSelector from 'components/ui/ProjectSelector';
import ConversationCard from './components/ConversationCard';
import FilterSidebar from './components/FilterSidebar';
import SearchBar from './components/SearchBar';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import { apiService } from '../../services/apiService';

const ConversationHistory = () => {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [filteredConversations, setFilteredConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilters, setSelectedFilters] = useState({
    dateRange: 'all',
    documentType: 'all',
    conversationLength: 'all',
    topicTags: []
  });
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sortBy, setSortBy] = useState('newest');
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const projectsData = await apiService.getProjects();
      const allProjects = [
        { id: null, name: 'All Projects', description: 'View all conversations' },
        { id: 0, name: 'General AI', description: 'Conversations without project context' },
        ...projectsData
      ];
      setProjects(allProjects);
      setSelectedProject(allProjects[0]); // Default to "All Projects"
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  };

  useEffect(() => {
    if (selectedProject !== null) {
      fetchHistory();
    }

    // Set up polling for realtime updates
    const pollInterval = setInterval(() => {
      fetchHistory(false); // fetch without showing loading state
    }, 10000);

    // Listen for manual refresh events
    const handleRefresh = () => fetchHistory(false);
    window.addEventListener('refresh-history', handleRefresh);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener('refresh-history', handleRefresh);
    };
  }, [selectedProject]);

  const fetchHistory = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      // Pass project_id to API if a specific project is selected
      const projectId = selectedProject?.id;
      const data = await apiService.getHistory(projectId);

      // Adapt backend data to frontend model
      const adaptedData = data.map(conv => ({
        ...conv,
        timestamp: new Date(conv.created_at),
        preview: "Chat session",
        messageCount: conv.message_count,
        documents: [],
        tags: [],
        isStarred: false
      }));
      setConversations(adaptedData);
      setFilteredConversations(adaptedData);
    } catch (error) {
      console.error("Error fetching history:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    filterAndSearchConversations();
  }, [searchQuery, selectedFilters, conversations, sortBy]);

  const filterAndSearchConversations = () => {
    let filtered = [...conversations];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(conv =>
        conv.title.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    switch (sortBy) {
      case 'newest':
        filtered.sort((a, b) => b.timestamp - a.timestamp);
        break;
      case 'oldest':
        filtered.sort((a, b) => a.timestamp - b.timestamp);
        break;
      case 'mostActive':
        filtered.sort((a, b) => b.messageCount - a.messageCount);
        break;
      case 'alphabetical':
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        break;
    }

    setFilteredConversations(filtered);
  };

  const handleContinueConversation = (conversationId) => {
    // Check if we need to load a specific project first
    const conv = conversations.find(c => c.id === conversationId);
    navigate(`/chat-interface?projectId=${conv.project_id}&conversationId=${conversationId}`);
  };

  const handleDeleteConversation = (conversationId) => {
    setConversationToDelete(conversationId);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (conversationToDelete) {
      try {
        await apiService.deleteConversation(conversationToDelete);
        setConversations(prev => prev.filter(conv => conv.id !== conversationToDelete));
      } catch (error) {
        console.error("Delete failed:", error);
      }
    }
    setIsDeleteModalOpen(false);
    setConversationToDelete(null);
  };

  const groupConversations = (convs) => {
    const groups = {
      Today: [],
      Yesterday: [],
      'Last 7 Days': [],
      'Earlier': []
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);

    convs.forEach(conv => {
      const date = new Date(conv.timestamp);
      if (date >= today) groups.Today.push(conv);
      else if (date >= yesterday) groups.Yesterday.push(conv);
      else if (date >= lastWeek) groups['Last 7 Days'].push(conv);
      else groups.Earlier.push(conv);
    });

    return Object.entries(groups).filter(([_, items]) => items.length > 0);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <Header />
        <Sidebar />
        <div className="ml-[260px] pt-20 px-8">
          <div className="animate-pulse space-y-6 max-w-[900px] mx-auto">
            <div className="h-10 bg-[#F1F5F9] rounded-xl w-1/3"></div>
            <div className="h-12 bg-[#F1F5F9] rounded-xl"></div>
            <div className="space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-24 bg-[#F1F5F9] rounded-xl"></div>)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const groupedConversations = groupConversations(filteredConversations);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Header />
      <Sidebar />

      <main className="ml-[260px] pt-16 min-h-screen">
        <div className="max-w-[900px] mx-auto px-8 py-10">
          {/* Header Section */}
          <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight mb-1">
                Chat History
              </h1>
              <p className="text-sm text-[#64748B]">Revisit your past insights and continue the dialogue.</p>
            </div>

            <button
              onClick={() => navigate('/chat-interface')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-xl transition-all duration-250 shadow-sm"
              style={{ boxShadow: '0 6px 18px rgba(59, 130, 246, 0.25)' }}
            >
              <Icon name="Plus" size={18} />
              <span>New Conversation</span>
            </button>
          </div>

          {/* Search & Project Filter Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
            <div className="md:col-span-2 relative">
              <Icon name="Search" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search through conversations..."
                className="w-full pl-11 pr-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-sm focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#93C5FD] outline-none transition-all duration-250"
              />
            </div>
            <ProjectSelector
              projects={projects}
              selectedProject={selectedProject}
              onSelectProject={setSelectedProject}
              className="w-full"
            />
          </div>

          {/* History Timeline */}
          {groupedConversations.length > 0 ? (
            <div className="relative space-y-8">
              {/* Timeline line */}
              <div className="absolute left-[15px] top-4 bottom-4 w-px bg-[#E2E8F0] hidden md:block" />

              {groupedConversations.map(([group, items]) => (
                <div key={group} className="relative">
                  {/* Group Header */}
                  <div className="flex items-center gap-3 mb-4 sticky top-20 z-10">
                    <div className="w-8 h-8 rounded-lg bg-[#3B82F6] text-white flex items-center justify-center shadow-sm text-xs font-bold ring-4 ring-[#F8FAFC] hidden md:flex">
                      <Icon name="Calendar" size={14} />
                    </div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8] bg-[#F8FAFC] px-2 py-1 rounded">
                      {group}
                    </h3>
                  </div>

                  <div className="space-y-3 md:ml-11">
                    {items.map((conversation) => (
                      <ConversationCard
                        key={conversation.id}
                        conversation={conversation}
                        isSelected={false}
                        onContinue={handleContinueConversation}
                        onDelete={handleDeleteConversation}
                        searchQuery={searchQuery}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 flex flex-col items-center">
              <div className="w-16 h-16 bg-[#EFF6FF] rounded-2xl flex items-center justify-center mb-5">
                <Icon name="MessageCircle" size={28} className="text-[#3B82F6]" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A] mb-2">No conversations found</h3>
              <p className="text-sm text-[#64748B] max-w-xs mb-6">Start a new chat to begin your AI journey.</p>
              <button
                onClick={() => navigate('/chat-interface')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-xl transition-all duration-250"
                style={{ boxShadow: '0 6px 18px rgba(59, 130, 246, 0.25)' }}
              >
                Start Chatting
              </button>
            </div>
          )}
        </div>
      </main>

      {isDeleteModalOpen && (
        <DeleteConfirmModal
          onConfirm={confirmDelete}
          onCancel={() => setIsDeleteModalOpen(false)}
          conversationTitle={conversations.find(c => c.id === conversationToDelete)?.title}
        />
      )}
    </div>
  );
};

export default ConversationHistory;