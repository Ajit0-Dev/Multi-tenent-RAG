import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { apiService } from 'services/apiService';

const GroupAssignmentModal = ({ isOpen, onClose, agent, groups, onSave }) => {
    const [loading, setLoading] = useState(false);
    const [assignedGroupIds, setAssignedGroupIds] = useState([]);

    useEffect(() => {
        if (agent && groups) {
            // Find which groups this agent belongs to
            const currentAssignments = groups
                .filter(g => g.agent_ids.includes(agent.id))
                .map(g => g.id);
            setAssignedGroupIds(currentAssignments);
        }
    }, [agent, groups, isOpen]);

    const handleToggle = async (groupId) => {
        try {
            setLoading(true);
            if (assignedGroupIds.includes(groupId)) {
                await apiService.removeAgentFromGroup(agent.id, groupId);
                setAssignedGroupIds(prev => prev.filter(id => id !== groupId));
            } else {
                await apiService.assignAgentToGroup(agent.id, groupId);
                setAssignedGroupIds(prev => [...prev, groupId]);
            }
            onSave(); // Refresh groups data in parent
        } catch (error) {
            console.error('Failed to update assignment:', error);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen || !agent) return null;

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
                            <h2 className="text-lg font-bold text-[#0F172A]">Assign Expertise</h2>
                            <p className="text-xs text-[#64748B]">Assign <b>{agent.name}</b> to expertise groups.</p>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-[#E2E8F0] rounded-full transition-colors text-[#64748B]">
                            <Icon name="X" size={18} />
                        </button>
                    </div>

                    <div className="p-6 max-h-[400px] overflow-y-auto">
                        {groups.length === 0 ? (
                            <div className="text-center py-8">
                                <p className="text-sm text-[#64748B]">No groups created yet.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {groups.map(group => (
                                    <button
                                        key={group.id}
                                        onClick={() => handleToggle(group.id)}
                                        disabled={loading}
                                        className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${assignedGroupIds.includes(group.id)
                                                ? 'border-[#3B82F6] bg-[#EFF6FF] ring-2 ring-[#3B82F6]/10'
                                                : 'border-[#E2E8F0] hover:border-[#3B82F6]/30'
                                            }`}
                                    >
                                        <div className="text-left">
                                            <p className={`font-bold text-sm ${assignedGroupIds.includes(group.id) ? 'text-[#3B82F6]' : 'text-[#0F172A]'}`}>
                                                {group.name}
                                            </p>
                                            <p className="text-xs text-[#64748B] mt-0.5 line-clamp-1">{group.description}</p>
                                        </div>
                                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${assignedGroupIds.includes(group.id)
                                                ? 'bg-[#3B82F6] border-[#3B82F6]'
                                                : 'border-[#E2E8F0]'
                                            }`}>
                                            {assignedGroupIds.includes(group.id) && <Icon name="Check" size={14} className="text-white" />}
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

export default GroupAssignmentModal;
