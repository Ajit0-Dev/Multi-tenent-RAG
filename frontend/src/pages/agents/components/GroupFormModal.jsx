import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { apiService } from 'services/apiService';
import { useAuth } from 'context/AuthContext';

const GroupFormModal = ({ isOpen, onClose, group, onSave }) => {
    const { user } = useAuth();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [greetingMessage, setGreetingMessage] = useState('');
    const [fallbackMessage, setFallbackMessage] = useState('');
    const [workingHours, setWorkingHours] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (group) {
                setName(group.name || '');
                setDescription(group.description || '');
                setGreetingMessage(group.greeting_message || '');
                setFallbackMessage(group.fallback_message || '');
                setWorkingHours(group.working_hours || '');
            } else {
                setName('');
                setDescription('');
                setGreetingMessage('');
                setFallbackMessage('');
                setWorkingHours('');
            }
        }
    }, [group, isOpen]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);
            const payload = {
                name,
                description,
                greeting_message: greetingMessage,
                fallback_message: fallbackMessage,
                working_hours: workingHours
            };

            if (group) {
                await apiService.updateAgentGroup(group.id, payload);
            } else {
                await apiService.createAgentGroup(payload);
            }
            onSave();
            onClose();
        } catch (error) {
            console.error('Failed to save group:', error);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0F172A]/40 backdrop-blur-sm">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
                >
                    <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
                        <h2 className="text-lg font-bold text-[#0F172A]">
                            {group ? 'Edit Group Settings' : 'New Expertise Group'}
                        </h2>
                        <button onClick={onClose} className="p-2 hover:bg-[#E2E8F0] rounded-full transition-colors text-[#64748B]">
                            <Icon name="X" size={18} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[85vh]">
                        <div className="space-y-5">
                            <div>
                                <label className="block text-sm font-semibold text-[#334155] mb-1.5">Group Name</label>
                                <input
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="e.g. Sales Elite, Tech Support"
                                    className="w-full px-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] outline-none transition-all text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-[#334155] mb-1.5">Description</label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Describe the expertise of this group..."
                                    rows={2}
                                    className="w-full px-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] outline-none transition-all text-sm resize-none"
                                />
                            </div>

                            <div className="pt-2 border-t border-[#F1F5F9]">
                                <h3 className="text-xs font-bold uppercase tracking-widest text-[#94A3B8] mb-4">Chatbot Behavior</h3>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-[#334155] mb-1.5 flex items-center gap-2">
                                            Greeting Message
                                            <span className="text-[10px] font-normal text-[#94A3B8] px-1.5 py-0.5 bg-slate-100 rounded">Group Specific</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={greetingMessage}
                                            onChange={(e) => setGreetingMessage(e.target.value)}
                                            placeholder="Hi! How can our Sales team help you today?"
                                            className="w-full px-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] outline-none transition-all text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-[#334155] mb-1.5 flex items-center gap-2">
                                            Fallback Message (Busy/Offline)
                                            <span className="text-[10px] font-normal text-[#94A3B8] px-1.5 py-0.5 bg-slate-100 rounded">Queue Mode</span>
                                        </label>
                                        <textarea
                                            value={fallbackMessage}
                                            onChange={(e) => setFallbackMessage(e.target.value)}
                                            placeholder="All our agents are currently busy. Please leave your details and we'll get back to you!"
                                            rows={2}
                                            className="w-full px-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] outline-none transition-all text-sm resize-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-[#334155] mb-1.5">Working Hours (Optional)</label>
                                        <input
                                            type="text"
                                            value={workingHours}
                                            onChange={(e) => setWorkingHours(e.target.value)}
                                            placeholder="Mon-Fri, 9AM - 6PM"
                                            className="w-full px-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] outline-none transition-all text-sm"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 px-4 py-2.5 text-sm font-semibold text-[#64748B] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading || !name}
                                className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md disabled:opacity-50 transition-all active:scale-95 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                                {group ? 'Save Changes' : 'Create Group'}
                            </button>
                        </div>
                    </form>
                </motion.div>
            </div>
        </AnimatePresence>

    );
};

export default GroupFormModal;
