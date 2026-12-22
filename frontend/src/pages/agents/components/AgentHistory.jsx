import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { apiService } from 'services/apiService';
import { motion, AnimatePresence } from 'framer-motion';

const AgentHistory = ({ agent, onClose }) => {
    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState(null);
    const [expandedMessages, setExpandedMessages] = useState([]);
    const [loadingMessages, setLoadingMessages] = useState(false);

    useEffect(() => {
        if (agent) loadConversations();
    }, [agent]);

    const loadConversations = async () => {
        try {
            setLoading(true);
            const data = await apiService.getAgentConversations(agent.id);
            setConversations(data);
        } catch (error) {
            console.error('Failed to load agent conversations:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleExpand = async (convId) => {
        if (expandedId === convId) {
            setExpandedId(null);
            setExpandedMessages([]);
            return;
        }
        try {
            setLoadingMessages(true);
            setExpandedId(convId);
            const detail = await apiService.getConversationDetail(convId);
            setExpandedMessages(detail.messages || []);
        } catch (error) {
            console.error('Failed to load conversation detail:', error);
        } finally {
            setLoadingMessages(false);
        }
    };

    const formatDate = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex justify-end"
                onClick={onClose}
            >
                {/* Backdrop */}
                <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />

                {/* Panel */}
                <motion.div
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                    className="relative w-full max-w-lg bg-white shadow-2xl h-full overflow-hidden flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center gap-3 px-6 py-4 border-b border-[#E2E8F0]">
                        <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                            style={{ backgroundColor: agent?.color_scheme || '#3B82F6' }}
                        >
                            {agent?.name?.charAt(0)?.toUpperCase() || 'A'}
                        </div>
                        <div className="flex-1">
                            <h3 className="text-base font-bold text-[#0F172A]">{agent?.name} — History</h3>
                            <p className="text-xs text-[#64748B]">{conversations.length} conversation(s)</p>
                        </div>
                        <button onClick={onClose} className="p-2 text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg transition-colors">
                            <Icon name="X" size={20} />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
                        {loading ? (
                            <div className="flex items-center justify-center py-16">
                                <div className="w-6 h-6 border-2 border-[#3B82F6] border-t-transparent rounded-full animate-spin" />
                            </div>
                        ) : conversations.length === 0 ? (
                            <div className="text-center py-16">
                                <Icon name="MessageCircle" size={36} className="text-[#CBD5E1] mx-auto mb-3" />
                                <p className="text-sm font-medium text-[#475569]">No conversations yet</p>
                                <p className="text-xs text-[#94A3B8] mt-1">Start chatting with this agent to see history here</p>
                            </div>
                        ) : (
                            conversations.map((conv) => (
                                <div key={conv.id} className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                                    <button
                                        onClick={() => toggleExpand(conv.id)}
                                        className="w-full flex items-center gap-3 p-4 text-left hover:bg-[#F8FAFC] transition-colors"
                                    >
                                        <div className="w-8 h-8 bg-[#EFF6FF] rounded-lg flex items-center justify-center flex-shrink-0">
                                            <Icon name="MessageSquare" size={15} className="text-[#3B82F6]" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-[#0F172A] truncate">{conv.title}</p>
                                            <p className="text-[11px] text-[#94A3B8] mt-0.5">{formatDate(conv.updated_at)} · {conv.message_count} messages</p>
                                        </div>
                                        <Icon name={expandedId === conv.id ? 'ChevronUp' : 'ChevronDown'} size={16} className="text-[#94A3B8]" />
                                    </button>

                                    <AnimatePresence>
                                        {expandedId === conv.id && (
                                            <motion.div
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                transition={{ duration: 0.2 }}
                                                className="overflow-hidden"
                                            >
                                                <div className="px-4 pb-4 space-y-2 border-t border-[#F1F5F9] pt-3 max-h-64 overflow-y-auto">
                                                    {loadingMessages ? (
                                                        <div className="flex items-center justify-center py-4">
                                                            <div className="w-5 h-5 border-2 border-[#3B82F6] border-t-transparent rounded-full animate-spin" />
                                                        </div>
                                                    ) : expandedMessages.map((msg) => (
                                                        <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                            <div className={`max-w-[85%] px-3 py-2 rounded-xl text-xs ${msg.role === 'user'
                                                                    ? 'bg-[#3B82F6] text-white rounded-br-none'
                                                                    : 'bg-[#F1F5F9] text-[#0F172A] rounded-bl-none'
                                                                }`}>
                                                                {msg.content?.length > 200 ? msg.content.substring(0, 200) + '...' : msg.content}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            ))
                        )}
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default AgentHistory;
