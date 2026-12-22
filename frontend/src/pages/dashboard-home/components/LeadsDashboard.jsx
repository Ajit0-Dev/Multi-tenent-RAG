import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { apiService } from 'services/apiService';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';

const LeadsDashboard = () => {
    const [leads, setLeads] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedLead, setSelectedLead] = useState(null);

    useEffect(() => {
        fetchLeads();
    }, []);

    const fetchLeads = async () => {
        setIsLoading(true);
        try {
            const data = await apiService.getLeads();
            setLeads(data);
        } catch (err) {
            console.error('Failed to fetch leads:', err);
            setError('Could not load leads. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const parseUserData = (userDataStr) => {
        try {
            return JSON.parse(userDataStr);
        } catch (e) {
            return { msg: userDataStr };
        }
    };

    return (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-7 shadow-sm">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
                        Client Leads & Requirements
                    </h2>
                    <p className="text-sm text-[#64748B] mt-1">
                        Data collected from floating chatbot onboarding
                    </p>
                </div>
                <button
                    onClick={fetchLeads}
                    className="p-2 hover:bg-[#F1F5F9] rounded-lg transition-colors text-[#64748B]"
                    title="Refresh"
                >
                    <Icon name="RefreshCcw" size={18} className={isLoading ? 'animate-spin' : ''} />
                </button>
            </div>

            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20">
                    <div className="w-10 h-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
                    <p className="text-sm text-[#64748B] font-medium">Loading leads...</p>
                </div>
            ) : error ? (
                <div className="text-center py-12 bg-red-50 rounded-xl border border-red-100">
                    <Icon name="AlertCircle" size={32} className="text-red-500 mx-auto mb-3" />
                    <p className="text-red-600 font-medium">{error}</p>
                </div>
            ) : leads.length === 0 ? (
                <div className="text-center py-16 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
                        <Icon name="UserPlus" size={28} className="text-[#94A3B8]" />
                    </div>
                    <h3 className="text-base font-semibold text-[#0F172A] mb-1">No leads yet</h3>
                    <p className="text-sm text-[#64748B] max-w-xs mx-auto">
                        New leads will appear here once visitors complete the chatbot onboarding.
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-[#F1F5F9]">
                                <th className="pb-4 pt-0 font-semibold text-xs text-[#64748B] uppercase tracking-wider">Client Info</th>
                                <th className="pb-4 pt-0 font-semibold text-xs text-[#64748B] uppercase tracking-wider text-center">Agent</th>
                                <th className="pb-4 pt-0 font-semibold text-xs text-[#64748B] uppercase tracking-wider">Date</th>
                                <th className="pb-4 pt-0 font-semibold text-xs text-[#64748B] uppercase tracking-wider text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                            {leads.map((lead) => {
                                const data = parseUserData(lead.user_data);
                                const leadName = data.full_name || data.name || data.fullName || data.Email?.split('@')[0] || 'Unknown';
                                const leadEmail = data.email || data.Email || 'No email provided';

                                return (
                                    <tr key={lead.id} className="group hover:bg-[#F8FAFC] transition-colors">
                                        <td className="py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-xs">
                                                    {leadName?.charAt(0)?.toUpperCase() || '?'}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-[#0F172A]">{leadName}</p>
                                                    <p className="text-xs text-[#64748B]">{leadEmail}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 text-center">
                                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EFF6FF] text-[#3B82F6] border border-[#DBEAFE]">
                                                {lead.agent?.name || 'General AI'}
                                            </span>
                                        </td>
                                        <td className="py-4">
                                            <p className="text-xs text-[#64748B]">
                                                {format(new Date(lead.created_at), 'MMM dd, yyyy')}
                                            </p>
                                            <p className="text-[10px] text-[#94A3B8]">
                                                {format(new Date(lead.created_at), 'hh:mm a')}
                                            </p>
                                        </td>
                                        <td className="py-4 text-right">
                                            <button
                                                onClick={() => setSelectedLead(lead)}
                                                className="text-xs font-bold text-[#3B82F6] hover:text-[#2563EB] bg-blue-50 px-3 py-1.5 rounded-lg transition-colors"
                                            >
                                                View Details
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Lead Details Modal */}
            <AnimatePresence>
                {selectedLead && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden"
                        >
                            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                                <h3 className="font-bold text-lg text-slate-900">Lead Requirements</h3>
                                <button onClick={() => setSelectedLead(null)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                                    <Icon name="X" size={20} className="text-slate-400" />
                                </button>
                            </div>

                            <div className="p-6 max-h-[60vh] overflow-y-auto">
                                <div className="grid grid-cols-2 gap-4 mb-8">
                                    <div className="bg-slate-50 p-3 rounded-xl">
                                        <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Source Agent</p>
                                        <p className="text-sm font-bold text-slate-900">{selectedLead.agent?.name || 'General AI'}</p>
                                    </div>
                                    <div className="bg-slate-50 p-3 rounded-xl">
                                        <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">Submitted On</p>
                                        <p className="text-sm font-bold text-slate-900">{format(new Date(selectedLead.created_at), 'PPp')}</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Collected Answers</h4>
                                    {Object.entries(parseUserData(selectedLead.user_data)).map(([question, answer], i) => (
                                        <div key={i} className="border-l-2 border-blue-500 pl-4 py-1">
                                            <p className="text-xs font-semibold text-slate-500 mb-1">{question}</p>
                                            <p className="text-sm font-bold text-slate-900 leading-relaxed">{answer}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
                                <button
                                    onClick={() => setSelectedLead(null)}
                                    className="px-6 py-2 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-all text-sm shadow-sm"
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default LeadsDashboard;
