
import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { apiService } from 'services/apiService';
import { motion, AnimatePresence } from 'framer-motion';

const APIIntegration = ({ projectId }) => {
    const [apiKeys, setApiKeys] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newKeyName, setNewKeyName] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [createdKey, setCreatedKey] = useState(null);
    const [logs, setLogs] = useState([]);
    const [logsLoading, setLogsLoading] = useState(false);
    const [selectedLog, setSelectedLog] = useState(null);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);




    useEffect(() => {
        if (projectId) {
            loadApiKeys();
            loadLogs();
            loadProjectDetails();
        }
    }, [projectId]);

    const loadProjectDetails = async () => {
        try {
            const projects = await apiService.getProjects();
            const currentProject = projects.find(p => p.id === projectId);
            if (currentProject) {
                // Any other project details if needed
            }
        } catch (error) {
            console.error('Failed to load project details:', error);
        }
    };



    const loadLogs = async () => {
        try {
            setLogsLoading(true);
            const data = await apiService.getProjectApiLogs(projectId);
            setLogs(data.logs || []);
        } catch (error) {
            console.error('Failed to load API logs:', error);
        } finally {
            setLogsLoading(false);
        }
    };


    const loadApiKeys = async () => {
        try {
            setLoading(true);
            const data = await apiService.getProjectApiKeys(projectId);
            setApiKeys(data);
        } catch (error) {
            console.error('Failed to load API keys:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateKey = async (e) => {
        e.preventDefault();
        if (!newKeyName.trim()) return;

        setIsCreating(true);
        try {
            const data = await apiService.createProjectApiKey(projectId, newKeyName);
            setCreatedKey(data); // This object contains the full 'key' string
            setNewKeyName('');
            loadApiKeys();
        } catch (error) {
            alert('Failed to generate API key');
        } finally {
            setIsCreating(false);
        }
    };

    const handleRevokeKey = async (keyId) => {

        if (!window.confirm('Are you sure you want to revoke this API key? External apps using this key will lose access immediately.')) return;

        try {
            await apiService.deleteProjectApiKey(projectId, keyId);
            setApiKeys(prev => prev.filter(k => k.id !== keyId));
        } catch (error) {
            alert('Failed to revoke key');
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        // Could add a toast here
    };

    const externalApiUrl = `${window.location.protocol}//${window.location.host}/api/external/chat`;

    return (
        <div className="space-y-8 py-4">
            {/* Header & Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white border border-[#E2E8F0] rounded-[2rem] p-6 shadow-sm">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 bg-[#EFF6FF] rounded-2xl flex items-center justify-center">
                            <Icon name="Key" size={24} className="text-[#3B82F6]" />
                        </div>
                        <div>
                            <p className="text-xs font-black uppercase tracking-widest text-[#94A3B8]">Active Keys</p>
                            <h4 className="text-2xl font-black text-[#0F172A]">{apiKeys.length}</h4>
                        </div>
                    </div>
                </div>

                <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-[2rem] p-6 text-white shadow-premium">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <h4 className="text-lg font-black tracking-tight mb-1">Developer Access</h4>
                            <p className="text-slate-400 text-sm">Connect your project to external websites, CRMs, or custom apps.</p>
                        </div>
                        <button
                            onClick={() => setIsCreateModalOpen(true)}
                            className="px-6 py-3 bg-white text-slate-900 font-black text-xs uppercase tracking-widest rounded-xl hover:bg-slate-100 transition-all active:scale-95 whitespace-nowrap"
                        >
                            Generate New Key
                        </button>
                    </div>
                </div>
            </div>

            {/* Keys Table */}
            <div className="bg-white border border-[#E2E8F0] rounded-[2rem] overflow-hidden shadow-sm">
                <div className="px-8 py-6 border-b border-[#F1F5F9] flex items-center justify-between bg-[#F8FAFC]">
                    <h3 className="text-sm font-black uppercase tracking-widest text-[#475569]">API Management</h3>
                </div>

                <div className="overflow-x-auto">
                    {loading ? (
                        <div className="py-20 flex flex-col items-center justify-center">
                            <div className="w-8 h-8 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin mb-4" />
                            <p className="text-sm font-medium text-[#64748B]">Loading keys...</p>
                        </div>
                    ) : apiKeys.length === 0 ? (
                        <div className="py-20 flex flex-col items-center justify-center text-center px-6">
                            <Icon name="ShieldAlert" size={40} className="text-[#CBD5E1] mb-4" />
                            <h4 className="text-lg font-black text-[#0F172A] mb-1">No API keys yet</h4>
                            <p className="text-sm text-[#64748B] max-w-xs">Generate a key to start using your project data outside of this dashboard.</p>
                        </div>
                    ) : (
                        <table className="w-full text-left">
                            <thead>
                                <tr className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] bg-[#F8FAFC]">
                                    <th className="px-8 py-4">Name</th>
                                    <th className="px-8 py-4">Key Prefix</th>
                                    <th className="px-8 py-4">Created</th>
                                    <th className="px-8 py-4">Last Used</th>
                                    <th className="px-8 py-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F1F5F9]">
                                {apiKeys.map(key => (
                                    <tr key={key.id} className="hover:bg-[#F8FAFC] transition-colors group">
                                        <td className="px-8 py-5">
                                            <span className="text-[15px] font-bold text-[#0F172A]">{key.name}</span>
                                        </td>
                                        <td className="px-8 py-5">
                                            <code className="text-xs font-mono bg-[#F1F5F9] px-2 py-1 rounded text-[#3B82F6]">{key.prefix}...</code>
                                        </td>
                                        <td className="px-8 py-5 text-sm text-[#64748B]">
                                            {new Date(key.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="px-8 py-5 text-sm text-[#64748B]">
                                            {key.last_used_at ? new Date(key.last_used_at).toLocaleDateString() : 'Never'}
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <button
                                                onClick={() => handleRevokeKey(key.id)}
                                                className="p-2 text-[#94A3B8] hover:text-[#EF4444] rounded-lg hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                                                title="Revoke Key"
                                            >
                                                <Icon name="Trash2" size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Quick Start / Documentation */}


            <div className="bg-white border border-[#E2E8F0] rounded-[2rem] p-8 shadow-sm">
                <h4 className="text-sm font-black uppercase tracking-widest text-[#475569] mb-6">Quick Start Guide</h4>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="w-6 h-6 bg-[#3B82F6] text-white rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0 mt-0.5">1</div>
                            <div>
                                <h5 className="text-[15px] font-bold text-[#0F172A] mb-1">HTTP Endpoint</h5>
                                <p className="text-sm text-[#64748B] mb-2">Send POST requests to the following URL:</p>
                                <div className="flex items-center gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0] group">
                                    <code className="text-[13px] font-mono text-[#3B82F6] flex-1 truncate">{externalApiUrl}</code>
                                    <button onClick={() => copyToClipboard(externalApiUrl)} className="p-1.5 text-[#94A3B8] hover:text-[#3B82F6] transition-colors"><Icon name="Copy" size={14} /></button>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <div className="w-6 h-6 bg-[#3B82F6] text-white rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0 mt-0.5">2</div>
                            <div>
                                <h5 className="text-[15px] font-bold text-[#0F172A] mb-1">Authorization</h5>
                                <p className="text-sm text-[#64748B]">Include your API Key in the request header:</p>
                                <code className="block mt-2 text-[13px] font-mono bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0] text-[#0F172A]">X-API-KEY: YOUR_SECRET_KEY</code>
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-50 border border-[#E2E8F0] rounded-2xl p-6">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8]">CURL EXAMPLE</span>
                            <button className="text-[10px] font-black uppercase tracking-widest text-[#3B82F6] hover:underline">Copy</button>
                        </div>
                        <pre className="text-xs font-mono text-[#334155] whitespace-pre-wrap leading-relaxed">
                            {`curl -X POST ${externalApiUrl} \\
  -H "X-API-KEY: YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "message": "Hello, search my documents!",
    "history": []
  }'`}
                        </pre>
                    </div>
                </div>
            </div>

            {/* API Activity Logs Section */}
            <div className="bg-white border border-[#E2E8F0] rounded-[2rem] overflow-hidden shadow-sm">
                <div className="px-8 py-6 border-b border-[#F1F5F9] flex items-center justify-between bg-[#F8FAFC]">
                    <h3 className="text-sm font-black uppercase tracking-widest text-[#475569]">Recent API Activity</h3>
                    <button
                        onClick={loadLogs}
                        className="p-2 text-[#64748B] hover:text-[#3B82F6] transition-colors"
                        title="Refresh Logs"
                    >
                        <Icon name="RefreshCw" size={16} className={logsLoading ? 'animate-spin' : ''} />
                    </button>
                </div>

                <div className="overflow-x-auto">
                    {logsLoading && logs.length === 0 ? (
                        <div className="py-20 flex flex-col items-center justify-center">
                            <div className="w-8 h-8 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin mb-4" />
                            <p className="text-sm font-medium text-[#64748B]">Fetching activity...</p>
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="py-20 flex flex-col items-center justify-center text-center px-6">
                            <div className="w-16 h-16 bg-[#F8FAFC] rounded-full flex items-center justify-center mb-4">
                                <Icon name="Activity" size={32} className="text-[#CBD5E1]" />
                            </div>
                            <h4 className="text-lg font-black text-[#0F172A] mb-1">No activity yet</h4>
                            <p className="text-sm text-[#64748B] max-w-xs">Your external API usage will be logged here in real-time.</p>
                        </div>
                    ) : (
                        <table className="w-full text-left">
                            <thead>
                                <tr className="text-[10px] font-black uppercase tracking-widest text-[#94A3B8] bg-[#F8FAFC]">
                                    <th className="px-8 py-4">Status</th>
                                    <th className="px-8 py-4">API Key</th>
                                    <th className="px-8 py-4">Endpoint</th>
                                    <th className="px-8 py-4">Latency</th>
                                    <th className="px-8 py-4">Date & Time</th>
                                    <th className="px-8 py-4 text-right">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F1F5F9]">
                                {logs.map(log => (
                                    <tr key={log.id} className="hover:bg-[#F8FAFC] transition-colors group">
                                        <td className="px-8 py-5">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-2 h-2 rounded-full ${log.status_code >= 400 ? 'bg-red-500' : 'bg-green-500'}`} />
                                                <span className={`text-xs font-bold ${log.status_code >= 400 ? 'text-red-600' : 'text-green-600'}`}>
                                                    {log.status_code}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5 text-sm font-medium text-[#334155]">
                                            {log.api_key_name || 'N/A'}
                                        </td>
                                        <td className="px-8 py-5">
                                            <code className="text-[11px] font-mono bg-slate-50 px-2 py-1 rounded border border-slate-100 text-slate-500">
                                                {log.method} {log.endpoint}
                                            </code>
                                        </td>
                                        <td className="px-8 py-5">
                                            <span className={`text-xs font-mono font-bold ${log.latency_ms > 1000 ? 'text-orange-500' : 'text-[#64748B]'}`}>
                                                {log.latency_ms}ms
                                            </span>
                                        </td>
                                        <td className="px-8 py-5 text-sm text-[#64748B]">
                                            {new Date(log.created_at).toLocaleString()}
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <button
                                                onClick={() => { setSelectedLog(log); setIsDrawerOpen(true); }}
                                                className="px-4 py-2 text-xs font-black uppercase tracking-widest text-[#3B82F6] hover:bg-blue-50 rounded-xl transition-all"
                                            >
                                                Inspect
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>


            {/* Modals */}
            <AnimatePresence>
                {isCreateModalOpen && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 overflow-hidden">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => !createdKey && setIsCreateModalOpen(false)}
                            className="absolute inset-0 bg-[#0F172A]/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            className="bg-white rounded-[2.5rem] shadow-2xl p-10 max-w-xl w-full relative z-[201] border border-[#E2E8F0]"
                        >
                            {createdKey ? (
                                <div className="text-center">
                                    <div className="w-20 h-20 bg-green-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                                        <Icon name="Check" size={40} className="text-green-500" />
                                    </div>
                                    <h3 className="text-2xl font-black text-[#0F172A] mb-2">API Key Generated</h3>
                                    <p className="text-[#64748B] mb-8">Copy this key now. For security, you won't be able to see it again.</p>

                                    <div className="bg-[#F8FAFC] border-2 border-dashed border-[#E2E8F0] rounded-2xl p-6 mb-8 group relative">
                                        <code className="text-lg font-mono text-[#0F172A] break-all">{createdKey.key}</code>
                                        <button
                                            onClick={() => copyToClipboard(createdKey.key)}
                                            className="absolute top-2 right-2 p-2 bg-white rounded-lg shadow-sm border border-[#E2E8F0] text-[#3B82F6] hover:bg-[#3B82F6] hover:text-white transition-all"
                                        >
                                            <Icon name="Copy" size={16} />
                                        </button>
                                    </div>

                                    <button
                                        onClick={() => { setIsCreateModalOpen(false); setCreatedKey(null); }}
                                        className="w-full py-4 bg-slate-900 text-white font-black text-sm uppercase tracking-widest rounded-2xl hover:bg-slate-800 transition-all"
                                    >
                                        Done, I've Copied It
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <h3 className="text-2xl font-black text-[#0F172A] mb-2">New Access Token</h3>
                                    <p className="text-[#64748B] mb-8">Give this key a name to remember what application it's for.</p>

                                    <form onSubmit={handleCreateKey} className="space-y-6">
                                        <div>
                                            <label className="block text-xs font-black uppercase tracking-widest text-[#475569] mb-3">Key Name</label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="e.g. Website Integration"
                                                value={newKeyName}
                                                onChange={(e) => setNewKeyName(e.target.value)}
                                                className="w-full px-6 py-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all"
                                                autoFocus
                                            />
                                        </div>

                                        <div className="flex gap-4 pt-4">
                                            <button
                                                type="button"
                                                onClick={() => setIsCreateModalOpen(false)}
                                                className="flex-1 py-4 text-sm font-black uppercase tracking-widest text-[#64748B] hover:bg-[#F8FAFC] rounded-2xl transition-all"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={isCreating}
                                                className="flex-2 px-8 py-4 bg-[#3B82F6] text-white font-black text-sm uppercase tracking-widest rounded-2xl hover:bg-[#2563EB] transition-all shadow-md shadow-blue-500/20 disabled:opacity-50"
                                            >
                                                {isCreating ? 'Generating...' : 'Generate Key'}
                                            </button>
                                        </div>
                                    </form>
                                </>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Log Detail Drawer */}
            <AnimatePresence>
                {isDrawerOpen && selectedLog && (
                    <div className="fixed inset-0 z-[300] flex justify-end overflow-hidden">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsDrawerOpen(false)}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                            className="w-full max-w-2xl bg-white shadow-2xl relative z-[301] h-full flex flex-col"
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${selectedLog.status_code >= 400 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                                            {selectedLog.status_code} {selectedLog.status_code >= 400 ? 'Error' : 'Success'}
                                        </span>
                                        <span className="text-xs text-slate-400 font-medium">{new Date(selectedLog.created_at).toLocaleString()}</span>
                                    </div>
                                    <h3 className="text-xl font-black text-slate-900">API Log Details</h3>
                                </div>
                                <button
                                    onClick={() => setIsDrawerOpen(false)}
                                    className="p-3 hover:bg-white rounded-2xl text-slate-400 hover:text-slate-900 transition-all border border-transparent hover:border-slate-200"
                                >
                                    <Icon name="X" size={24} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-8 space-y-8 chatbot-scroll-premium">
                                {/* Metadata Grid */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">API Key</p>
                                        <p className="text-sm font-bold text-slate-700">{selectedLog.api_key_name}</p>
                                    </div>
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Latency</p>
                                        <p className="text-sm font-bold text-slate-700">{selectedLog.latency_ms}ms</p>
                                    </div>
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Method / Path</p>
                                        <p className="text-sm font-bold text-slate-700">{selectedLog.method} {selectedLog.endpoint}</p>
                                    </div>
                                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">IP Address</p>
                                        <p className="text-sm font-bold text-slate-700">{selectedLog.user_ip || 'Internal'}</p>
                                    </div>
                                </div>

                                {/* Payload Sections */}
                                <div className="space-y-6">
                                    <div className="space-y-3">
                                        <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Request Payload</h4>
                                        <div className="bg-slate-900 rounded-2xl p-6 overflow-x-auto shadow-inner">
                                            <pre className="text-[13px] font-mono text-blue-300 leading-relaxed whitespace-pre-wrap">
                                                {JSON.stringify(JSON.parse(selectedLog.request_payload || '{}'), null, 2)}
                                            </pre>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Response Payload</h4>
                                        <div className="bg-slate-900 rounded-2xl p-6 overflow-x-auto shadow-inner">
                                            <pre className="text-[13px] font-mono text-green-300 leading-relaxed whitespace-pre-wrap">
                                                {JSON.stringify(JSON.parse(selectedLog.response_payload || '{}'), null, 2)}
                                            </pre>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

        </div>
    );
};

export default APIIntegration;
