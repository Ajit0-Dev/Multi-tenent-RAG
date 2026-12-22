
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    X, User, MapPin, Globe, Clock, Activity, MessageCircle,
    ExternalLink, Calendar, Shield, Zap, Layout, ArrowRight,
    Eye, MousePointer2, Send, Cpu
} from 'lucide-react';
import apiService from '../../../services/apiService';
import { format, formatDistanceToNow } from 'date-fns';

const VisitorDetailsDrawer = ({ visitorId, onClose }) => {
    const [visitor, setVisitor] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchDetail = async () => {
            setIsLoading(true);
            try {
                const data = await apiService.getVisitorDetail(visitorId);
                setVisitor(data);
            } catch (error) {
                console.error("Failed to fetch visitor detail:", error);
            } finally {
                setIsLoading(false);
            }
        };
        if (visitorId) fetchDetail();
    }, [visitorId]);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex justify-end"
            onClick={onClose}
        >
            <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col"
                onClick={e => e.stopPropagation()}
            >
                {/* Drawer Header */}
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                            <User size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 leading-tight">Visitor Detail</h2>
                            <p className="text-sm font-medium text-slate-400 font-mono tracking-tighter">
                                {isLoading ? 'Loading...' : visitor?.fingerprint.substring(0, 16)}...
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2.5 hover:bg-white rounded-xl text-slate-400 hover:text-slate-600 transition-all border border-transparent hover:border-slate-200"
                    >
                        <X size={20} />
                    </button>
                </div>

                {isLoading ? (
                    <DrawerSkeleton />
                ) : (
                    <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                        {/* Quick Stats */}
                        <div className="grid grid-cols-3 gap-4 mb-10">
                            <StatItem label="Total Visits" value={visitor.visit_count} icon={Activity} color="blue" />
                            <StatItem label="Conversations" value={visitor.conversation_count} icon={MessageCircle} color="purple" />
                            <StatItem label="First Seen" value={format(new Date(visitor.first_seen), 'MMM d')} icon={Calendar} color="green" />
                        </div>

                        {/* Profile Info Section */}
                        <div className="mb-10">
                            <SectionHeader title="Visitor Profile" icon={Shield} />
                            <div className="grid grid-cols-2 gap-y-6 gap-x-8 bg-slate-50/50 p-6 rounded-3xl border border-slate-100">
                                <InfoRow label="Location" value={`${visitor.city || 'Unknown City'}, ${visitor.country || 'Global'}`} icon={MapPin} />
                                <InfoRow label="Last IP Address" value={visitor.last_ip || 'Hidden'} icon={Globe} />
                                <InfoRow label="Preferred Language" value="English (US)" icon={Layout} />
                                <InfoRow label="Active Since" value={formatDistanceToNow(new Date(visitor.first_seen)) + ' ago'} icon={Clock} />
                            </div>
                        </div>

                        {/* Timeline Section */}
                        <div className="mb-10">
                            <SectionHeader title="Activity Timeline" icon={Zap} />
                            <div className="space-y-8 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100 ml-1">
                                {visitor.logs && visitor.logs.length > 0 ? (
                                    visitor.logs.map((log, index) => (
                                        <TimelineItem key={log.id} log={log} isLast={index === visitor.logs.length - 1} />
                                    ))
                                ) : (
                                    <div className="text-center py-10 text-slate-400 italic text-sm bg-slate-50 rounded-2xl">
                                        No activity logs recorded for this visitor.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Footer Actions */}
                <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex gap-3">
                    <button className="flex-1 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-all shadow-sm flex items-center justify-center gap-2">
                        <MessageCircle size={18} />
                        View Full Chat History
                    </button>
                    <button className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2">
                        <Shield size={18} />
                        White-list Visitor
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

const SectionHeader = ({ title, icon: Icon }) => (
    <div className="flex items-center gap-2 mb-4">
        <Icon size={16} className="text-blue-500" />
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">{title}</h3>
    </div>
);

const StatItem = ({ label, value, icon: Icon, color }) => {
    const colors = {
        blue: "text-blue-600 bg-blue-50",
        purple: "text-purple-600 bg-purple-50",
        green: "text-green-600 bg-green-50"
    };
    return (
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
            <div className={`w-8 h-8 rounded-xl ${colors[color]} flex items-center justify-center mb-2`}>
                <Icon size={18} />
            </div>
            <div className="text-xl font-bold text-slate-900">{value}</div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-tighter">{label}</div>
        </div>
    );
};

const InfoRow = ({ label, value, icon: Icon }) => (
    <div className="flex items-start gap-3">
        <div className="mt-0.5 text-slate-300">
            <Icon size={16} />
        </div>
        <div>
            <div className="text-[10px] uppercase font-bold text-slate-400 tracking-tight leading-none mb-1">{label}</div>
            <div className="text-sm font-bold text-slate-800">{value}</div>
        </div>
    </div>
);

const TimelineItem = ({ log, isLast }) => {
    const getEventIcon = (type) => {
        switch (type) {
            case 'PAGE_LOAD': return { icon: Eye, color: 'text-blue-500', bg: 'bg-blue-50', label: 'Page Visit' };
            case 'CHAT_OPEN': return { icon: Layout, color: 'text-purple-500', bg: 'bg-purple-50', label: 'Opened Chat' };
            case 'CHAT_MESSAGE_SENT': return { icon: Send, color: 'text-emerald-500', bg: 'bg-emerald-50', label: 'Sent Message' };
            case 'VISITOR_HIT': return { icon: Cpu, color: 'text-orange-500', bg: 'bg-orange-50', label: 'System Ping' };
            default: return { icon: Activity, color: 'text-slate-500', bg: 'bg-slate-50', label: type };
        }
    };

    const { icon: Icon, color, bg, label } = getEventIcon(log.event_type);
    const metadata = log.metadata_json ? JSON.parse(log.metadata_json) : null;

    return (
        <div className="relative pl-10">
            <div className={`absolute left-0 top-0.5 w-6 h-6 rounded-full ${bg} flex items-center justify-center z-10 ring-4 ring-white`}>
                <Icon size={12} className={color} />
            </div>
            <div className="flex justify-between items-start">
                <div>
                    <h4 className="text-sm font-bold text-slate-800">{label}</h4>
                    {metadata && metadata.message_preview && (
                        <p className="text-xs text-slate-500 mt-1 italic border-l-2 border-slate-100 pl-2 leading-relaxed">
                            "{metadata.message_preview}"
                        </p>
                    )}
                    {log.url && (
                        <div className="text-[10px] text-blue-500 font-bold mt-1.5 flex items-center gap-1 hover:underline cursor-pointer">
                            <ExternalLink size={10} />
                            {log.url}
                        </div>
                    )}
                </div>
                <div className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md uppercase">
                    {format(new Date(log.created_at), 'p')}
                </div>
            </div>
            <div className="text-[10px] text-slate-300 mt-1 font-medium">
                {format(new Date(log.created_at), 'MMMM do, yyyy')}
            </div>
        </div>
    );
};

const DrawerSkeleton = () => (
    <div className="p-8 animate-pulse space-y-8">
        <div className="flex gap-4">
            <div className="h-20 flex-1 bg-slate-50 rounded-3xl" />
            <div className="h-20 flex-1 bg-slate-50 rounded-3xl" />
            <div className="h-20 flex-1 bg-slate-50 rounded-3xl" />
        </div>
        <div className="h-40 bg-slate-50 rounded-3xl" />
        <div className="space-y-4">
            <div className="h-10 bg-slate-50 rounded-xl" />
            <div className="h-10 bg-slate-50 rounded-xl" />
            <div className="h-10 bg-slate-50 rounded-xl" />
        </div>
    </div>
);

export default VisitorDetailsDrawer;
