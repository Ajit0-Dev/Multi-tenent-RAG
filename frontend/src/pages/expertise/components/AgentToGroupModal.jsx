import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { apiService } from 'services/apiService';

const AgentToGroupModal = ({ isOpen, onClose, group, allAgents, onSave }) => {
    const [loading, setLoading] = useState(false);
    const [assignedAgentIds, setAssignedAgentIds] = useState([]);

    useEffect(() => {
        if (group) {
            setAssignedAgentIds(group.agent_ids || []);
        }
    }, [group, isOpen]);

    const handleToggle = async (agentId) => {
        try {
            setLoading(true);
            if (assignedAgentIds.includes(agentId)) {
                await apiService.removeAgentFromGroup(agentId, group.id);
                setAssignedAgentIds(prev => prev.filter(id => id !== agentId));
            } else {
                await apiService.assignAgentToGroup(agentId, group.id);
                setAssignedAgentIds(prev => [...prev, agentId]);
            }
            onSave(); // Refresh data in parent
        } catch (error) {
            console.error('Failed to update assignment:', error);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen || !group) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0F172A]/40 backdrop-blur-sm">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
                >
                    <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
                        <div>
                            <h2 className="text-lg font-bold text-[#0F172A]">Manage Experts</h2>
                            <p className="text-xs text-[#64748B]">Assign agents to <b>{group.name}</b></p>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-[#E2E8F0] rounded-full transition-colors text-[#64748B]">
                            <Icon name="X" size={18} />
                        </button>
                    </div>

                    <div className="p-6 max-h-[400px] overflow-y-auto">
                        {allAgents.length === 0 ? (
                            <div className="text-center py-8">
                                <p className="text-sm text-[#64748B]">No agents created yet.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {allAgents.map(agent => (
                                    <button
                                        key={agent.id}
                                        onClick={() => handleToggle(agent.id)}
                                        disabled={loading}
                                        className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${assignedAgentIds.includes(agent.id)
                                            ? 'border-[#3B82F6] bg-[#EFF6FF] ring-2 ring-[#3B82F6]/10'
                                            : 'border-[#E2E8F0] hover:border-[#3B82F6]/30'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-[#E2E8F0] flex items-center justify-center overflow-hidden flex-shrink-0">
                                                {agent.image_url ? <img src={agent.image_url} alt="" className="w-full h-full object-cover" /> : (agent.name?.charAt(0))}
                                            </div>
                                            <div className="text-left">
                                                <p className={`font-bold text-sm ${assignedAgentIds.includes(agent.id) ? 'text-[#3B82F6]' : 'text-[#0F172A]'}`}>
                                                    {agent.name}
                                                </p>
                                                <p className="text-xs text-[#64748B] line-clamp-1">{agent.description || 'Expert Persona'}</p>
                                            </div>
                                        </div>
                                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${assignedAgentIds.includes(agent.id)
                                            ? 'bg-[#3B82F6] border-[#3B82F6]'
                                            : 'border-[#E2E8F0]'
                                            }`}>
                                            {assignedAgentIds.includes(agent.id) && <Icon name="Check" size={14} className="text-white" />}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="p-6 border-t border-[#E2E8F0] bg-[#F8FAFC]">
                        <button
                            onClick={onClose}
                            className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-xl shadow-md transition-all active:scale-95"
                        >
                            Done
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default AgentToGroupModal;
