import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from 'components/AppIcon';
import { apiService } from 'services/apiService';
import GroupFormModal from 'pages/agents/components/GroupFormModal';
import AgentToGroupModal from './components/AgentToGroupModal';

const ExpertiseGroupsPage = () => {
    const [groups, setGroups] = useState([]);
    const [agents, setAgents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState(null);
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const [groupsData, agentsData] = await Promise.all([
                apiService.getAgentGroups(),
                apiService.getAgents()
            ]);
            setGroups(groupsData);
            setAgents(agentsData);
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadGroups = async () => {
        try {
            const data = await apiService.getAgentGroups();
            setGroups(data);
        } catch (error) {
            console.error('Failed to load groups:', error);
        }
    };

    const handleDeleteGroup = async (groupId) => {
        if (window.confirm('Are you sure you want to delete this group?')) {
            try {
                await apiService.deleteAgentGroup(groupId);
                loadData(); // Reload both to be safe
            } catch (error) {
                console.error('Failed to delete group:', error);
            }
        }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto min-h-screen bg-[#F8FAFC]">
            {/* Header */}
            <div className="flex justify-between items-center mb-10">
                <div>
                    <h1 className="text-3xl font-extrabold text-[#0F172A] tracking-tight">Expertise Groups</h1>
                    <p className="text-[#64748B] mt-1 text-base">Organize your agents into departments and expertise areas.</p>
                </div>
                <button
                    onClick={() => { setSelectedGroup(null); setIsGroupModalOpen(true); }}
                    className="flex items-center gap-2 px-6 py-3 bg-[#3B82F6] text-white rounded-xl hover:bg-[#2563EB] transition-all shadow-lg shadow-blue-500/20 font-semibold"
                >
                    <Icon name="Plus" size={20} />
                    New Group
                </button>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-32 space-y-4">
                    <div className="w-12 h-12 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin" />
                    <p className="text-[#64748B] font-medium">Loading...</p>
                </div>
            ) : groups.length === 0 ? (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white border-2 border-dashed border-[#E2E8F0] rounded-3xl p-20 flex flex-col items-center text-center"
                >
                    <div className="w-20 h-20 bg-[#F1F5F9] rounded-2xl flex items-center justify-center mb-6">
                        <Icon name="Users" size={40} className="text-[#94A3B8]" />
                    </div>
                    <h3 className="text-xl font-bold text-[#1E293B] mb-2">No Groups Yet</h3>
                    <p className="text-[#64748B] max-w-sm mb-8 leading-relaxed">
                        Create your first expertise group to start organizing your agents by department or skill.
                    </p>
                    <button
                        onClick={() => setIsGroupModalOpen(true)}
                        className="px-8 py-3 bg-[#0F172A] text-white rounded-xl hover:bg-black transition-all font-semibold"
                    >
                        Create Your First Group
                    </button>
                </motion.div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {groups.map((group) => (
                        <motion.div
                            key={group.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm hover:shadow-xl transition-all group"
                        >
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-3 bg-blue-50 rounded-xl">
                                    <Icon name="Users" className="text-blue-600" size={24} />
                                </div>
                                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => { setSelectedGroup(group); setIsGroupModalOpen(true); }}
                                        className="p-2 hover:bg-blue-50 text-[#64748B] hover:text-blue-600 rounded-lg transition-colors"
                                    >
                                        <Icon name="Edit" size={16} />
                                    </button>
                                    <button
                                        onClick={() => handleDeleteGroup(group.id)}
                                        className="p-2 hover:bg-red-50 text-[#64748B] hover:text-red-600 rounded-lg transition-colors"
                                    >
                                        <Icon name="Trash" size={16} />
                                    </button>
                                </div>
                            </div>
                            <h3 className="text-lg font-bold text-[#0F172A] mb-2">{group.name}</h3>
                            <p className="text-sm text-[#64748B] mb-6 line-clamp-2 min-h-[40px] leading-relaxed">
                                {group.description || 'No description provided.'}
                            </p>
                            <div className="flex items-center justify-between pt-4 border-t border-[#F1F5F9]">
                                <div className="flex items-center gap-2">
                                    <div className="flex -space-x-2">
                                        {(group.agent_ids || []).slice(0, 3).map((id, index) => {
                                            const agent = agents.find(a => a.id === id);
                                            return (
                                                <div key={id} className="w-9 h-9 rounded-full border-2 border-white bg-[#3B82F6] flex items-center justify-center text-[10px] text-white font-bold overflow-hidden relative group/avatar" title={`${agent?.name || 'Unknown'} (${agent?.current_chats || 0}/${agent?.max_capacity || 5} chats)`}>
                                                    {agent?.image_url ? <img src={agent.image_url} alt="" className="w-full h-full object-cover" /> : (agent?.name?.charAt(0) || '?')}
                                                    {/* Status Dot */}
                                                    <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border border-white ${agent?.is_online ? 'bg-green-500' : 'bg-slate-300'}`} />
                                                </div>
                                            );
                                        })}
                                        {(group.agent_ids?.length || 0) > 3 && (
                                            <div className="w-8 h-8 rounded-full border-2 border-white bg-[#F1F5F9] flex items-center justify-center text-[10px] font-bold text-[#64748B]">
                                                +{(group.agent_ids?.length || 0) - 3}
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-xs font-semibold text-[#64748B]">
                                        {group.agent_ids?.length || 0} Agents
                                    </span>
                                </div>
                                <button
                                    className="text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors flex items-center gap-1"
                                    onClick={() => { setSelectedGroup(group); setIsAssignModalOpen(true); }}
                                >
                                    Manage
                                    <Icon name="ChevronRight" size={14} />
                                </button>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}

            <GroupFormModal
                isOpen={isGroupModalOpen}
                onClose={() => setIsGroupModalOpen(false)}
                group={selectedGroup}
                onSave={loadGroups}
            />

            <AgentToGroupModal
                isOpen={isAssignModalOpen}
                onClose={() => setIsAssignModalOpen(false)}
                group={selectedGroup}
                allAgents={agents}
                onSave={loadGroups}
            />
        </div>
    );
};

export default ExpertiseGroupsPage;
