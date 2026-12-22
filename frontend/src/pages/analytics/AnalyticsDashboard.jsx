
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Users, UserCheck, UserPlus, Clock, Search, Filter,
    MapPin, Globe, Calendar, ArrowRight, MessageCircle,
    Activity, Zap, ChevronRight, MoreHorizontal, Download
} from 'lucide-react';
import apiService from '../../services/apiService';
import { format } from 'date-fns';
import VisitorDetailsDrawer from './components/VisitorDetailsDrawer';

const AnalyticsDashboard = () => {
    const [visitors, setVisitors] = useState([]);
    const [stats, setStats] = useState({
        total_visitors: 0,
        repeat_rate: 0,
        active_24h: 0,
        new_today: 0
    });
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedVisitor, setSelectedVisitor] = useState(null);
    const [filter, setFilter] = useState({ loyalty: 'all', country: '' });

    useEffect(() => {
        fetchData();
    }, [filter]);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [visitorsData, statsData] = await Promise.all([
                apiService.getVisitors(filter.loyalty !== 'all' ? { loyalty: filter.loyalty } : {}),
                apiService.getAnalyticsStats()
            ]);
            setVisitors(visitorsData);
            setStats(statsData);
        } catch (error) {
            console.error("Failed to fetch analytics:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const filteredVisitors = visitors.filter(v =>
        v.fingerprint.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.last_ip?.includes(searchTerm) ||
        (v.city && v.city.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="p-8 bg-slate-50 min-h-screen">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="flex justify-between items-end mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Visitor Insights</h1>
                        <p className="text-slate-500 mt-1 flex items-center gap-2">
                            <Zap size={14} className="text-blue-500" />
                            Live tracking and behavior analytics for your chatbot
                        </p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={fetchData}
                            className="p-2.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-all shadow-sm"
                            title="Refresh Data"
                        >
                            <RefreshCw size={20} className={isLoading ? "animate-spin" : ""} />
                        </button>
                        <button className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 font-semibold">
                            <Download size={18} />
                            Export CSV
                        </button>
                    </div>
                </div>

                {/* KPI Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                    <KPICard
                        title="Total Visitors"
                        value={stats.total_visitors}
                        icon={Users}
                        color="blue"
                        trend="+12%"
                    />
                    <KPICard
                        title="Repeat Rate"
                        value={`${stats.repeat_rate}%`}
                        icon={UserCheck}
                        color="green"
                        trend="Stable"
                    />
                    <KPICard
                        title="Active (24h)"
                        value={stats.active_24h}
                        icon={Clock}
                        color="purple"
                        trend="Live"
                    />
                    <KPICard
                        title="New Today"
                        value={stats.new_today}
                        icon={UserPlus}
                        color="orange"
                        trend="+5 today"
                    />
                </div>

                {/* Search & Filter Bar */}
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6 flex flex-wrap items-center gap-4">
                    <div className="relative flex-1 min-w-[300px]">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search by Fingerprint, IP or City..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-blue-500/20 transition-all text-sm font-medium"
                        />
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex bg-slate-100 p-1 rounded-xl">
                            <FilterTab active={filter.loyalty === 'all'} label="All" onClick={() => setFilter({ ...filter, loyalty: 'all' })} />
                            <FilterTab active={filter.loyalty === 'new'} label="New" onClick={() => setFilter({ ...filter, loyalty: 'new' })} />
                            <FilterTab active={filter.loyalty === 'returning'} label="Returning" onClick={() => setFilter({ ...filter, loyalty: 'returning' })} />
                        </div>

                        <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50">
                            <Globe size={16} />
                            All Countries
                        </button>
                    </div>
                </div>

                {/* Visitors Table */}
                <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50/50 border-b border-slate-100">
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Visitor / Identity</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Location</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Activity</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Last Seen</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Visits</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {isLoading ? (
                                <LoadingSkeleton />
                            ) : filteredVisitors.length > 0 ? (
                                filteredVisitors.map((v) => (
                                    <VisitorRow key={v.id} visitor={v} onClick={() => setSelectedVisitor(v)} />
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="px-6 py-20 text-center">
                                        <div className="flex flex-col items-center opacity-40">
                                            <Users size={48} className="mb-4" />
                                            <p className="text-lg font-medium">No visitors found</p>
                                            <p className="text-sm">Try adjusting your filters or search term</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <AnimatePresence>
                {selectedVisitor && (
                    <VisitorDetailsDrawer
                        visitorId={selectedVisitor.id}
                        onClose={() => setSelectedVisitor(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
};

const KPICard = ({ title, value, icon: Icon, color, trend }) => {
    const colors = {
        blue: "bg-blue-50 text-blue-600 border-blue-100",
        green: "bg-emerald-50 text-emerald-600 border-emerald-100",
        purple: "bg-violet-50 text-violet-600 border-violet-100",
        orange: "bg-orange-50 text-orange-600 border-orange-100"
    };

    return (
        <motion.div
            whileHover={{ y: -5 }}
            className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all"
        >
            <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-2xl border ${colors[color]}`}>
                    <Icon size={24} />
                </div>
                <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-slate-100 text-slate-500 uppercase tracking-wider">
                    {trend}
                </span>
            </div>
            <div>
                <p className="text-slate-500 text-sm font-medium">{title}</p>
                <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
            </div>
        </motion.div>
    );
};

const FilterTab = ({ active, label, onClick }) => (
    <button
        onClick={onClick}
        className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${active ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
    >
        {label}
    </button>
);

const VisitorRow = ({ visitor, onClick }) => (
    <motion.tr
        whileHover={{ backgroundColor: '#f8fafc' }}
        onClick={onClick}
        className="cursor-pointer group transition-colors"
    >
        <td className="px-6 py-5">
            <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-500 font-bold text-xs ring-2 ring-white shadow-sm overflow-hidden">
                    {visitor.fingerprint.substring(0, 2).toUpperCase()}
                </div>
                <div>
                    <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        {visitor.fingerprint.substring(0, 12)}...
                        {visitor.visit_count > 1 && (
                            <span className="text-[9px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full uppercase">Repeat</span>
                        )}
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium font-mono">{visitor.last_ip || 'No IP recorded'}</div>
                </div>
            </div>
        </td>
        <td className="px-6 py-5">
            <div className="flex flex-col">
                <span className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                    <MapPin size={14} className="text-red-400" />
                    {visitor.city || 'Unknown City'}
                </span>
                <span className="text-[11px] text-slate-400 ml-5">{visitor.country || 'Global'}</span>
            </div>
        </td>
        <td className="px-6 py-5">
            <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                    {[...Array(Math.min(3, visitor.visit_count))].map((_, i) => (
                        <div key={i} className="w-6 h-6 rounded-full bg-blue-50 border-2 border-white flex items-center justify-center text-[8px] text-blue-600 font-bold">
                            <Activity size={10} />
                        </div>
                    ))}
                </div>
                <span className="text-xs text-slate-500 font-medium">Session Active</span>
            </div>
        </td>
        <td className="px-6 py-5">
            <div className="flex flex-col">
                <span className="text-sm font-medium text-slate-700">{format(new Date(visitor.last_seen), 'MMM d, p')}</span>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Clock size={10} />
                    Recently active
                </span>
            </div>
        </td>
        <td className="px-6 py-5">
            <div className="flex items-center gap-2">
                <div className="text-sm font-bold text-slate-900">{visitor.visit_count}</div>
                <div className="text-[10px] text-slate-400 font-medium">hits</div>
            </div>
        </td>
        <td className="px-6 py-5">
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button className="p-2 hover:bg-white rounded-lg text-slate-400 hover:text-blue-500 transition-colors shadow-sm border border-transparent hover:border-slate-100">
                    <MessageCircle size={18} />
                </button>
                <button className="p-2 hover:bg-white rounded-lg text-slate-400 hover:text-slate-600 transition-colors shadow-sm border border-transparent hover:border-slate-100">
                    <ChevronRight size={18} />
                </button>
            </div>
        </td>
    </motion.tr>
);

const RefreshCw = ({ className, size }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
        <path d="M16 16h5v5" />
    </svg>
);

const LoadingSkeleton = () => (
    <>
        {[...Array(5)].map((_, i) => (
            <tr key={i} className="animate-pulse">
                <td className="px-6 py-4"><div className="h-10 w-48 bg-slate-100 rounded-xl" /></td>
                <td className="px-6 py-4"><div className="h-8 w-32 bg-slate-50 rounded-xl" /></td>
                <td className="px-6 py-4"><div className="h-8 w-24 bg-slate-50 rounded-xl" /></td>
                <td className="px-6 py-4"><div className="h-8 w-32 bg-slate-50 rounded-xl" /></td>
                <td className="px-6 py-4"><div className="h-8 w-12 bg-slate-50 rounded-xl" /></td>
                <td className="px-6 py-4"><div className="h-8 w-20 bg-slate-50 rounded-xl" /></td>
            </tr>
        ))}
    </>
);

export default AnalyticsDashboard;
