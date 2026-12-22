import React from 'react';
import Icon from 'components/AppIcon';
import { motion } from 'framer-motion';

const statusConfig = {
    active: { label: 'Active', color: 'text-[#22C55E]', bg: 'bg-[#F0FDF4]', dot: 'bg-[#22C55E]' },
    inactive: { label: 'Inactive', color: 'text-[#F59E0B]', bg: 'bg-[#FFFBEB]', dot: 'bg-[#F59E0B]' },
    draft: { label: 'Draft', color: 'text-[#94A3B8]', bg: 'bg-[#F1F5F9]', dot: 'bg-[#94A3B8]' },
};

const AgentCard = ({ agent, onEdit, onCopy, onDelete, onChat, onHistory, onManageGroups }) => {
    const status = statusConfig[agent.status] || statusConfig.draft;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-[3px] hover:shadow-[0_20px_40px_rgba(15,23,42,0.08)] hover:border-[#93C5FD] group"
        >
            {/* Color accent top bar */}
            <div className="h-1.5" style={{ backgroundColor: agent.color_scheme || '#3B82F6' }} />

            <div className="p-5">
                {/* Header row */}
                <div className="flex items-start gap-3 mb-4">
                    {/* Avatar */}
                    <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-white font-bold text-lg"
                        style={{ backgroundColor: agent.color_scheme || '#3B82F6' }}
                    >
                        {agent.image_url ? (
                            <img src={agent.image_url} alt={agent.name} className="w-full h-full rounded-xl object-cover" />
                        ) : (
                            agent.name?.charAt(0)?.toUpperCase() || 'A'
                        )}
                    </div>

                    <div className="flex-1 min-w-0">
                        <h3 className="text-base font-bold text-[#0F172A] truncate group-hover:text-[#3B82F6] transition-colors">
                            {agent.name}
                        </h3>
                        <p className="text-xs text-[#64748B] truncate mt-0.5">{agent.description || 'No description'}</p>
                    </div>

                    {/* Status badges */}
                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide rounded-full ${status.bg} ${status.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                            {status.label}
                        </span>
                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-50 border border-slate-100 rounded-lg">
                            <span className={`w-1.5 h-1.5 rounded-full ${agent.is_online ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`} />
                            <span className="text-[9px] font-bold text-[#64748B]">{agent.is_online ? 'ONLINE' : 'OFFLINE'}</span>
                        </div>
                    </div>
                </div>

                {/* Stats row */}
                <div className="flex items-center gap-4 mb-4 text-xs text-[#64748B]">
                    <span className="flex items-center gap-1">
                        <Icon name="MessageCircle" size={13} />
                        {agent.conversation_count || 0} chats
                    </span>
                    <span className="flex items-center gap-1">
                        <Icon name="FolderOpen" size={13} />
                        {agent.project_ids?.length || 0} projects
                    </span>
                    <span className="flex items-center gap-1">
                        <Icon name="HelpCircle" size={13} />
                        {agent.questions?.length || 0} questions
                    </span>
                </div>

                {/* Voice & Greeting preview */}
                {agent.voice_id && (
                    <div className="flex items-center gap-1.5 mb-3 text-xs text-[#64748B]">
                        <Icon name="Volume2" size={13} className="text-[#3B82F6]" />
                        <span>Voice: {agent.voice_id}</span>
                    </div>
                )}

                {/* Action buttons */}
                <div className="flex items-center gap-2 pt-3 border-t border-[#F1F5F9]">
                    <button
                        onClick={() => onChat(agent)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white rounded-lg transition-all hover:opacity-90"
                        style={{ backgroundColor: agent.color_scheme || '#3B82F6' }}
                    >
                        <Icon name="MessageSquare" size={14} />
                        Chat
                    </button>
                    <button
                        onClick={() => onHistory(agent)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#475569] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg transition-colors"
                    >
                        <Icon name="Clock" size={14} />
                        History
                    </button>
                    <button
                        onClick={() => onEdit(agent)}
                        className="p-2 text-[#64748B] hover:text-[#3B82F6] hover:bg-[#EFF6FF] rounded-lg transition-colors"
                        title="Edit"
                    >
                        <Icon name="Pencil" size={15} />
                    </button>
                    <button
                        onClick={() => onCopy(agent)}
                        className="p-2 text-[#64748B] hover:text-[#22C55E] hover:bg-[#F0FDF4] rounded-lg transition-colors"
                        title="Copy"
                    >
                        <Icon name="Copy" size={15} />
                    </button>
                    <button
                        onClick={() => onManageGroups(agent)}
                        className="p-2 text-[#64748B] hover:text-[#8B5CF6] hover:bg-[#F5F3FF] rounded-lg transition-colors"
                        title="Manage Groups"
                    >
                        <Icon name="Plus" size={15} />
                    </button>
                    <button
                        onClick={() => onDelete(agent)}
                        className="p-2 text-[#64748B] hover:text-[#EF4444] hover:bg-[#FEF2F2] rounded-lg transition-colors"
                        title="Delete"
                    >
                        <Icon name="Trash2" size={15} />
                    </button>
                </div>

            </div>
        </motion.div>
    );
};

export default AgentCard;
