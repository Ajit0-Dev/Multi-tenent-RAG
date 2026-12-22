import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from 'components/AppIcon';
import Header from 'components/ui/Header';
import Sidebar from 'components/ui/Sidebar';
import { apiService } from 'services/apiService';

const MonitoringDashboard = () => {
    const [agents, setAgents] = useState([]);
    const [summary, setSummary] = useState({
        online_agents: 0,
        total_agents: 0,
        active_sessions: 0,
        avg_workload_percent: 0
    });
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(new Date());

    useEffect(() => {
        fetchData();
        const interval = setInterval(() => {
            fetchData(false);
        }, 10000); // Refresh every 10 seconds
        return () => clearInterval(interval);
    }, []);

    const fetchData = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const [agentsData, summaryData] = await Promise.all([
                apiService.getLiveAgents(),
                apiService.getLiveSummary()
            ]);
            setAgents(agentsData);
            setSummary(summaryData);
            setLastUpdated(new Date());
        } catch (error) {
            console.error('Failed to fetch monitoring data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCompleteSession = async (conversationId) => {
        if (window.confirm('Are you sure you want to manually mark this session as completed?')) {
            try {
                await apiService.completeConversation(conversationId);
                fetchData(false);
            } catch (error) {
                alert('Failed to complete session');
            }
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            <Header />
            <Sidebar />

            <main className="ml-[260px] pt-20 px-8 pb-12">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="flex justify-between items-end mb-8">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                <span className="text-[10px] font-bold text-green-600 uppercase tracking-widest">Live System Status</span>
                            </div>
                            <h1 className="text-3xl font-extrabold text-[#0F172A] tracking-tight">Agent Monitoring</h1>
                            <p className="text-[#64748B] mt-1">Real-time oversight of your team's availability and workload.</p>
                        </div>
                        <div className="text-right">
                            <button
                                onClick={() => fetchData()}
                                className="p-2 hover:bg-white rounded-lg transition-colors text-[#64748B] flex items-center gap-2 text-xs font-semibold"
                            >
                                <Icon name="RefreshCw" size={14} className={loading ? 'animate-spin' : ''} />
                                Last sync: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </button>
                        </div>
                    </div>

                    {/* Summary Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                        <StatCard
                            title="Online Agents"
                            value={summary.online_agents}
                            subtext={`of ${summary.total_agents} total agents`}
                            icon="UserCheck"
                            color="blue"
                        />
                        <StatCard
                            title="Active Sessions"
                            value={summary.active_sessions}
                            subtext="Currently connected"
                            icon="MessageSquare"
                            color="green"
                        />
                        <StatCard
                            title="Avg. Workload"
                            value={`${summary.avg_workload_percent}%`}
                            subtext="Combined capacity"
                            icon="Activity"
                            color="purple"
                        />
                        <StatCard
                            title="Today's Leads"
                            value="--"
                            subtext="New inquiries"
                            icon="Zap"
                            color="orange"
                        />
                    </div>

                    {/* Agents Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div>
                            <h2 className="text-lg font-bold text-[#1E293B] mb-5 flex items-center gap-2">
                                <Icon name="Users" size={20} className="text-[#64748B]" />
                                Team Availability
                            </h2>
                            <div className="space-y-4">
                                {agents.map(agent => (
                                    <AgentStatusRow key={agent.id} agent={agent} />
                                ))}
                            </div>
                        </div>

                        <div>
                            <h2 className="text-lg font-bold text-[#1E293B] mb-5 flex items-center gap-2">
                                <Icon name="Zap" size={20} className="text-[#64748B]" />
                                Live Conversation Feed
                            </h2>
                            <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-sm">
                                <div className="max-h-[600px] overflow-y-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead className="bg-[#F8FAFC] sticky top-0 z-10">
                                            <tr>
                                                <th className="px-6 py-4 text-[10px] font-black uppercase text-[#64748B] tracking-wider">Session</th>
                                                <th className="px-6 py-4 text-[10px] font-black uppercase text-[#64748B] tracking-wider">Assigned To</th>
                                                <th className="px-6 py-4 text-[10px] font-black uppercase text-[#64748B] tracking-wider">Activity</th>
                                                <th className="px-6 py-4 text-[10px] font-black uppercase text-[#64748B] tracking-wider">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#F1F5F9]">
                                            {agents.flatMap(a => a.active_sessions.map(s => ({ ...s, agent_name: a.name }))).length === 0 ? (
                                                <tr>
                                                    <td colSpan="4" className="px-6 py-20 text-center text-[#94A3B8] text-sm italic">
                                                        No active sessions at the moment.
                                                    </td>
                                                </tr>
                                            ) : (
                                                agents.flatMap(a => a.active_sessions.map(s => ({ ...s, agent_name: a.name }))).map(session => (
                                                    <tr key={session.id} className="hover:bg-slate-50 transition-colors">
                                                        <td className="px-6 py-4">
                                                            <div className="font-bold text-sm text-[#0F172A] mb-0.5">{session.title}</div>
                                                            <div className="text-[10px] text-[#94A3B8]">ID: {session.id}</div>
                                                        </td>
                                                        <td className="px-6 py-4 text-sm font-medium text-[#64748B]">
                                                            {session.agent_name}
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-2 text-xs font-semibold text-green-600">
                                                                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                                                                {session.message_count} messages
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <button
                                                                onClick={() => handleCompleteSession(session.id)}
                                                                className="px-3 py-1.5 bg-slate-100 hover:bg-red-50 hover:text-red-600 text-[#64748B] rounded-lg text-xs font-bold transition-all"
                                                            >
                                                                Complete
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

const StatCard = ({ title, value, subtext, icon, color }) => {
    const colors = {
        blue: 'bg-blue-50 text-blue-600 border-blue-100',
        green: 'bg-green-50 text-green-600 border-green-100',
        purple: 'bg-purple-50 text-purple-600 border-purple-100',
        orange: 'bg-orange-50 text-orange-600 border-orange-100',
    };

    return (
        <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl border ${colors[color]}`}>
                    <Icon name={icon} size={24} />
                </div>
            </div>
            <div className="text-2xl font-black text-[#0F172A] mb-1">{value}</div>
            <div className="text-xs font-bold text-[#64748B] uppercase tracking-wider">{title}</div>
            <div className="mt-4 pt-4 border-t border-[#F1F5F9] text-[10px] text-[#94A3B8] font-medium uppercase tracking-widest">
                {subtext}
            </div>
        </div>
    );
};

const AgentStatusRow = ({ agent }) => {
    const workloadPercent = (agent.current_chats / agent.max_capacity) * 100;
    const isBusy = workloadPercent >= 100;

    return (
        <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] hover:border-blue-200 transition-all shadow-sm flex items-center justify-between group">
            <div className="flex items-center gap-4">
                <div className="relative w-12 h-12 rounded-xl bg-slate-100 overflow-hidden border border-[#E2E8F0]">
                    {agent.image_url ? (
                        <img src={agent.image_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-slate-400">
                            {agent.name.charAt(0)}
                        </div>
                    )}
                    <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${agent.is_online ? 'bg-green-500' : 'bg-slate-300'}`} />
                </div>
                <div>
                    <div className="font-bold text-[#0F172A]">{agent.name}</div>
                    <div className="text-xs text-[#64748B] flex items-center gap-1.5">
                        {isBusy ? (
                            <span className="text-red-500 font-bold uppercase tracking-tighter">At Full Capacity</span>
                        ) : (
                            <span>{agent.is_online ? 'Available for chats' : 'Currently Offline'}</span>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex flex-col items-end gap-2 min-w-[140px]">
                <div className="flex justify-between w-full text-[10px] font-black tracking-wider uppercase">
                    <span className={isBusy ? 'text-red-600' : 'text-[#64748B]'}>Workload</span>
                    <span className="text-[#0F172A]">{agent.current_chats} / {agent.max_capacity}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${workloadPercent}%` }}
                        className={`h-full rounded-full ${isBusy ? 'bg-red-500' : 'bg-blue-500'}`}
                    />
                </div>
            </div>
        </div>
    );
};

export default MonitoringDashboard;
