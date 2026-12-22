import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from './AppIcon';
import { apiService } from '../services/apiService';

const LeadFormModal = ({ isOpen, onClose, agent, onSubmit, conversationId }) => {
    const [formData, setFormData] = useState({});
    const [questions, setQuestions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (isOpen && agent) {
            loadAgentQuestions();
        }
    }, [isOpen, agent]);

    const loadAgentQuestions = async () => {
        setIsLoading(true);
        try {
            if (agent.questions && agent.questions.length > 0) {
                setQuestions(agent.questions);
            } else {
                const fullAgent = await apiService.getAgent(agent.id);
                setQuestions(fullAgent.questions || []);
            }
        } catch (error) {
            console.error('Failed to load agent questions:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleChange = (questionId, value) => {
        setFormData(prev => ({
            ...prev,
            [questionId]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            // Aggregate both default fields and dynamic questions
            const userData = {
                'full_name': formData['full_name'] || '',
                'email': formData['email'] || '',
                'requested_role': formData['role'] || '',
                'reason': formData['reason'] || ''
            };

            // Add any additional dynamic questions
            questions.forEach(q => {
                if (formData[q.id]) {
                    userData[q.question_text] = formData[q.id];
                }
            });

            const leadData = {
                agent_id: agent.id,
                conversation_id: conversationId,
                target_project_id: agent.project_ids?.[0] || null,
                user_data: userData
            };

            await apiService.createLead(leadData);
            onSubmit(userData);
            onClose();
        } catch (error) {
            console.error('Failed to submit request:', error);
            alert('Failed to submit your request. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
                onClick={onClose}
            >
                <motion.div
                    initial={{ scale: 0.9, y: 20, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: 1 }}
                    exit={{ scale: 0.9, y: 20, opacity: 0 }}
                    className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
                    onClick={e => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="p-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex justify-between items-center">
                        <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                                <Icon name="FileText" size={24} color="white" />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold">Request Access</h3>
                                <p className="text-blue-100 text-sm">{agent?.name} Portal</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                            <Icon name="X" size={20} color="white" />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="p-8 overflow-y-auto custom-scrollbar">
                        {isLoading ? (
                            <div className="flex flex-col items-center justify-center py-12 space-y-4">
                                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                <p className="text-slate-500 font-medium">Loading requirements...</p>
                            </div>
                        ) : (
                            <form id="access-request-form" onSubmit={handleSubmit} className="space-y-5">
                                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-start space-x-3 mb-4">
                                    <Icon name="Info" size={18} className="text-blue-600 mt-0.5" />
                                    <p className="text-sm text-blue-800 leading-relaxed">
                                        Please provide these details to request access to the <strong>{agent?.name || 'project'}</strong>.
                                    </p>
                                </div>

                                {/* Default Fields */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Full Name *</label>
                                        <input
                                            type="text" required
                                            placeholder="Your Name"
                                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm"
                                            onChange={(e) => handleChange('full_name', e.target.value)}
                                            value={formData['full_name'] || ''}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Work Email *</label>
                                        <input
                                            type="email" required
                                            placeholder="email@company.com"
                                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm"
                                            onChange={(e) => handleChange('email', e.target.value)}
                                            value={formData['email'] || ''}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Requested Role *</label>
                                    <select
                                        required
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm appearance-none"
                                        onChange={(e) => handleChange('role', e.target.value)}
                                        value={formData['role'] || ''}
                                    >
                                        <option value="">Select a role...</option>
                                        <option value="Viewer">Viewer (Read Only)</option>
                                        <option value="Contributor">Contributor (Edit Content)</option>
                                        <option value="Manager">Manager (Full Control)</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">Reason for Access *</label>
                                    <textarea
                                        required
                                        rows={2}
                                        placeholder="Briefly explain why you need access..."
                                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm resize-none"
                                        onChange={(e) => handleChange('reason', e.target.value)}
                                        value={formData['reason'] || ''}
                                    />
                                </div>

                                {questions.length > 0 && (
                                    <div className="pt-4 border-t border-slate-100 mt-4">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Additional Information</p>
                                        <div className="space-y-4">
                                            {questions.map((q) => (
                                                <div key={q.id} className="space-y-2">
                                                    <label className="block text-sm font-bold text-slate-700 ml-1">
                                                        {q.question_text}{q.is_mandatory && <span className="text-red-500 ml-1">*</span>}
                                                    </label>

                                                    {q.question_type === 'options' ? (
                                                        <select
                                                            required={q.is_mandatory}
                                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm"
                                                            onChange={(e) => handleChange(q.id, e.target.value)}
                                                            value={formData[q.id] || ''}
                                                        >
                                                            <option value="">Select an option...</option>
                                                            {JSON.parse(q.options_json || '[]').map((opt, i) => (
                                                                <option key={i} value={opt}>{opt}</option>
                                                            ))}
                                                        </select>
                                                    ) : (
                                                        <input
                                                            type="text"
                                                            required={q.is_mandatory}
                                                            placeholder="Enter your answer..."
                                                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm"
                                                            onChange={(e) => handleChange(q.id, e.target.value)}
                                                            value={formData[q.id] || ''}
                                                        />
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </form>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end items-center space-x-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-2.5 text-slate-600 font-bold hover:bg-slate-200 rounded-xl transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            form="access-request-form"
                            type="submit"
                            disabled={isSubmitting || isLoading}
                            className={`px-8 py-2.5 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-all flex items-center space-x-2 ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''
                                }`}
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>Submitting...</span>
                                </>
                            ) : (
                                <>
                                    <Icon name="Send" size={18} />
                                    <span>Submit Request</span>
                                </>
                            )}
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default LeadFormModal;
