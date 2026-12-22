import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from 'components/ui/Header';
import Sidebar from 'components/ui/Sidebar';
import Icon from 'components/AppIcon';
import { apiService } from 'services/apiService';
import { motion, AnimatePresence } from 'framer-motion';
import AgentCard from './components/AgentCard';
import AgentFormModal from './components/AgentFormModal';
import AgentHistory from './components/AgentHistory';
import GroupFormModal from './components/GroupFormModal';
import GroupAssignmentModal from './components/GroupAssignmentModal';


const fadeInUp = {
    hidden: { opacity: 0, y: 20 },
    visible: (i = 0) => ({
        opacity: 1,
        y: 0,
        transition: { delay: i * 0.1, duration: 0.35, ease: [0.4, 0, 0.2, 1] }
    })
};

const AgentsPage = () => {
    const navigate = useNavigate();
    const [agents, setAgents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedAgent, setSelectedAgent] = useState(null);
    const [historyAgent, setHistoryAgent] = useState(null);

    useEffect(() => {
        loadAgents();
    }, []);

    const loadAgents = async () => {
        try {
            setLoading(true);
            const data = await apiService.getAgents();
            setAgents(data);
        } catch (error) {
            console.error('Failed to load agents:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = () => {
        setSelectedAgent(null);
        setIsModalOpen(true);
    };

    const handleEdit = (agent) => {
        setSelectedAgent(agent);
        setIsModalOpen(true);
    };

    const handleCopy = async (agent) => {
        try {
            await apiService.copyAgent(agent.id);
            loadAgents();
        } catch (error) {
            console.error('Failed to copy agent:', error);
        }
    };

    const handleDelete = async (agent) => {
        if (!window.confirm(`Are you sure you want to delete "${agent.name}"?`)) return;
        try {
            await apiService.deleteAgent(agent.id);
            loadAgents();
        } catch (error) {
            console.error('Failed to delete agent:', error);
        }
    };

    const handleChat = (agent) => {
        navigate('/chat-interface', { state: { agentId: agent.id } });
    };

    const filteredAgents = agents.filter(a => {
        const matchesSearch = a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            a.description?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            <Header />
            <Sidebar />

            <main className="ml-[260px] pt-16 min-h-screen">
                <div className="max-w-[1200px] mx-auto px-8 py-10">

                    {/* Page Header */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                        <div>
                            <motion.div initial="hidden" animate="visible" variants={fadeInUp} custom={0}>
                                <h1 className="text-3xl font-bold text-[#0F172A] tracking-tight">AI Agents</h1>
                                <p className="text-[#64748B] mt-1">Create and customize autonomous personas for different tasks.</p>
                            </motion.div>
                        </div>
                        <motion.button
                            initial="hidden" animate="visible" variants={fadeInUp} custom={1}
                            onClick={handleCreate}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-[15px] font-semibold rounded-xl transition-all shadow-md active:scale-95"
                        >
                            <Icon name="Plus" size={18} />
                            <span>Create New Agent</span>
                        </motion.button>
                    </div>

                    {/* Filters & Search */}
                    <motion.div
                        initial="hidden" animate="visible" variants={fadeInUp} custom={2}
                        className="flex flex-col md:flex-row items-center gap-4 mb-8"
                    >
                        <div className="relative flex-1 w-full">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]">
                                <Icon name="Search" size={18} />
                            </span>
                            <input
                                type="text"
                                placeholder="Search agents by name..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-11 pr-4 py-2.5 bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] transition-all"
                            />
                        </div>

                        <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-[#E2E8F0] w-full md:w-auto overflow-x-auto">
                            {['all', 'active', 'inactive', 'draft'].map((status) => (
                                <button
                                    key={status}
                                    onClick={() => setStatusFilter(status)}
                                    className={`px-4 py-1.5 text-xs font-semibold rounded-lg capitalize transition-all whitespace-nowrap ${statusFilter === status
                                        ? 'bg-[#3B82F6] text-white shadow-sm'
                                        : 'text-[#64748B] hover:text-[#0F172A]'
                                        }`}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                    </motion.div>


                    {/* Content Grid */}
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20">
                            <div className="w-10 h-10 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin mb-4" />
                            <p className="text-[#64748B] font-medium">Loading...</p>
                        </div>
                    ) : (
                        <>
                            {filteredAgents.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-20 bg-white border border-dashed border-[#E2E8F0] rounded-3xl w-full">
                                    <h3 className="text-xl font-bold text-[#0F172A]">No agents found</h3>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                    {filteredAgents.map((agent) => (
                                        <AgentCard
                                            key={agent.id}
                                            agent={agent}
                                            onEdit={handleEdit}
                                            onCopy={handleCopy}
                                            onDelete={handleDelete}
                                            onChat={handleChat}
                                            onHistory={(a) => setHistoryAgent(a)}
                                        />
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>


            </main>

            {/* Modals & Panels */}
            <AgentFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                agent={selectedAgent}
                onSave={loadAgents}
            />


            {historyAgent && (
                <AgentHistory
                    agent={historyAgent}
                    onClose={() => setHistoryAgent(null)}
                />
            )}
        </div>
    );
};

export default AgentsPage;
