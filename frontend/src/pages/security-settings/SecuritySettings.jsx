import React, { useState, useEffect } from 'react';
import Header from 'components/ui/Header';
import Sidebar from 'components/ui/Sidebar';
import Icon from 'components/AppIcon';
import apiService from 'services/apiService';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const TABS = [
    { id: 'domains', label: 'Domain Whitelist', icon: 'Shield' },
    { id: 'apikeys', label: 'API Keys', icon: 'Key' },
    { id: 'embed', label: 'Embed Script', icon: 'Code2' },
];

const SecuritySettings = () => {
    const [projects, setProjects] = useState([]);
    const [selectedProjectId, setSelectedProjectId] = useState(null);
    const [allowedDomains, setAllowedDomains] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState(null);
    const [activeTab, setActiveTab] = useState('domains');

    // API Keys state
    const [apiKeys, setApiKeys] = useState([]);
    const [apiKeysLoading, setApiKeysLoading] = useState(false);
    const [newKeyName, setNewKeyName] = useState('');
    const [creatingKey, setCreatingKey] = useState(false);
    const [newKeyValue, setNewKeyValue] = useState(null); // Show once after creation

    // Embed
    const [copied, setCopied] = useState(false);
    const [groups, setGroups] = useState([]);
    const [selectedGroupId, setSelectedGroupId] = useState('');

    useEffect(() => {
        loadProjects();
        loadGroups();
    }, []);

    useEffect(() => {
        if (selectedProjectId) {
            loadApiKeys();
        }
    }, [selectedProjectId]);

    const loadProjects = async () => {
        try {
            setIsLoading(true);
            const data = await apiService.getProjects();
            setProjects(data);
            if (data.length > 0) {
                setSelectedProjectId(data[0].id);
                setAllowedDomains(data[0].allowed_domains || '');
            }
        } catch (error) {
            console.error('Failed to load projects:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const loadGroups = async () => {
        try {
            const data = await apiService.getAgentGroups();
            setGroups(data);
        } catch (error) {
            console.error('Failed to load groups:', error);
        }
    };

    const loadApiKeys = async () => {
        if (!selectedProjectId) return;
        try {
            setApiKeysLoading(true);
            const data = await apiService.getProjectApiKeys(selectedProjectId);
            setApiKeys(data);
        } catch (error) {
            console.error('Failed to load API keys:', error);
        } finally {
            setApiKeysLoading(false);
        }
    };



    const handleSaveDomains = async () => {
        if (!selectedProjectId) return;
        setIsSaving(true);
        setSaveStatus(null);
        try {
            await apiService.updateProject(selectedProjectId, { allowed_domains: allowedDomains });
            setSaveStatus({ type: 'success', message: 'Security settings saved successfully!' });
            setProjects(prev => prev.map(p => p.id === selectedProjectId ? { ...p, allowed_domains: allowedDomains } : p));
        } catch (error) {
            setSaveStatus({ type: 'error', message: 'Failed to update settings.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleCreateKey = async () => {
        if (!newKeyName.trim() || !selectedProjectId) return;
        try {
            setCreatingKey(true);
            const data = await apiService.createProjectApiKey(selectedProjectId, newKeyName.trim());
            setNewKeyValue(data.key); // Show full key only once
            setNewKeyName('');
            await loadApiKeys();
        } catch (err) {
            console.error('Failed to create API key:', err);
        } finally {
            setCreatingKey(false);
        }
    };

    const handleDeleteKey = async (keyId) => {
        if (!window.confirm('Are you sure you want to delete this API key? The chatbot will stop working for any site using it.')) return;
        try {
            await apiService.deleteProjectApiKey(selectedProjectId, keyId);
            await loadApiKeys();
        } catch (err) {
            console.error('Failed to delete API key:', err);
        }
    };

    const getEmbedSnippet = () => {
        const primaryKey = apiKeys.find(k => k.is_active);
        const keyText = primaryKey ? `${primaryKey.prefix}************************` : 'YOUR_API_KEY_HERE';
        const groupAttr = selectedGroupId ? ` data-group-id="${selectedGroupId}"` : '';
        return `<script src="${API_BASE_URL}/widget-loader.js" data-api-key="${keyText}"${groupAttr} async></script>`;
    };

    const copySnippet = (text) => {
        navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            <Header />
            <Sidebar />

            <main className="ml-0 md:ml-64 pt-16 transition-all duration-300">
                <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
                    {/* Page Header */}
                    <div className="mb-8">
                        <h1 className="text-3xl font-black text-[#0F172A] mb-2">Security & Access</h1>
                        <p className="text-[#64748B]">Manage security policies, API keys, and chatbot embed code.</p>
                    </div>

                    {/* Tabs */}
                    <div className="flex items-center gap-2 mb-6 bg-white border border-[#E2E8F0] rounded-2xl p-1.5 w-fit">
                        {TABS.map(tab => (
                            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${activeTab === tab.id ? 'bg-[#3B82F6] text-white shadow-sm' : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'}`}>
                                <Icon name={tab.icon} size={15} />
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Tab: Domain Whitelist */}
                    {activeTab === 'domains' && (
                        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 shadow-sm">
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
                                        <Icon name="Shield" size={20} className="text-red-500" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-[#1E293B]">Domain Whitelisting</h3>
                                        <p className="text-sm text-[#64748B]">Restrict where your chatbot can be embedded.</p>
                                    </div>
                                </div>
                                <button onClick={handleSaveDomains} disabled={isSaving || !selectedProjectId}
                                    className="px-6 py-2.5 bg-slate-900 text-white font-bold text-sm rounded-xl hover:bg-slate-800 transition-all disabled:opacity-50">
                                    {isSaving ? 'Saving...' : 'Save Settings'}
                                </button>
                            </div>

                            {saveStatus && (
                                <div className={`mb-5 p-4 rounded-xl flex items-center gap-3 ${saveStatus.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                    <Icon name={saveStatus.type === 'success' ? 'CheckCircle' : 'AlertCircle'} size={18} />
                                    <span className="text-sm font-semibold">{saveStatus.message}</span>
                                </div>
                            )}

                            <div className="p-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                                <label className="block text-xs font-bold uppercase tracking-widest text-[#94A3B8] mb-3">Allowed Domains</label>
                                <textarea value={allowedDomains} onChange={e => setAllowedDomains(e.target.value)}
                                    placeholder="example.com, myapp.io, testing.local" rows={4}
                                    className="w-full px-4 py-3 bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" />
                                <div className="mt-3 flex items-start gap-2">
                                    <Icon name="Info" size={14} className="text-blue-500 mt-0.5 flex-shrink-0" />
                                    <p className="text-xs text-[#64748B]">
                                        Comma-separated list of domains where the chatbot is allowed to load. <strong className="text-slate-900">localhost</strong> and <strong className="text-slate-900">127.0.0.1</strong> are always allowed for development.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Tab: API Keys */}
                    {activeTab === 'apikeys' && (
                        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 shadow-sm">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-yellow-50 rounded-xl flex items-center justify-center">
                                    <Icon name="Key" size={20} className="text-yellow-500" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[#1E293B]">API Keys</h3>
                                    <p className="text-sm text-[#64748B]">Create API keys to authenticate your embedded chatbot.</p>
                                </div>
                            </div>

                            {newKeyValue && (
                                <div className="mb-5 p-4 bg-green-50 border border-green-200 rounded-xl">
                                    <p className="text-sm font-bold text-green-800 mb-1">✅ Key created! Copy it now — it won't be shown again.</p>
                                    <div className="flex items-center gap-2 bg-white p-3 rounded-lg border border-green-200">
                                        <code className="text-xs flex-1 break-all text-green-900">{newKeyValue}</code>
                                        <button onClick={() => copySnippet(newKeyValue)} className="px-3 py-1 bg-green-600 text-white text-xs rounded-lg font-semibold">Copy</button>
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-3 mb-6">
                                <input value={newKeyName} onChange={e => setNewKeyName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleCreateKey()}
                                    placeholder='Key name, e.g. "Main Website"'
                                    className="flex-1 px-4 py-2.5 border border-[#E2E8F0] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
                                <button onClick={handleCreateKey} disabled={creatingKey || !newKeyName.trim()}
                                    className="px-5 py-2.5 bg-[#3B82F6] text-white text-sm font-bold rounded-xl hover:bg-[#2563EB] disabled:opacity-50 transition-all">
                                    {creatingKey ? 'Creating...' : '+ Generate Key'}
                                </button>
                            </div>

                            {apiKeysLoading ? (
                                <div className="py-8 flex justify-center"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>
                            ) : apiKeys.length === 0 ? (
                                <div className="text-center py-12 border-2 border-dashed border-[#E2E8F0] rounded-xl">
                                    <Icon name="Key" size={28} className="text-[#CBD5E1] mx-auto mb-2" />
                                    <p className="text-sm text-[#94A3B8]">No API keys yet. Create one to embed the chatbot.</p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {apiKeys.map(key => (
                                        <div key={key.id} className="flex items-center justify-between p-4 border border-[#E2E8F0] rounded-xl">
                                            <div>
                                                <p className="text-sm font-semibold text-[#0F172A]">{key.name}</p>
                                                <p className="text-xs text-[#94A3B8] font-mono">{key.prefix}••••••••</p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className={`text-xs font-bold px-2 py-1 rounded-full ${key.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                    {key.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                                <button onClick={() => handleDeleteKey(key.id)} className="p-1.5 text-[#94A3B8] hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                                                    <Icon name="Trash2" size={15} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Tab: Embed Script */}
                    {activeTab === 'embed' && (
                        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 shadow-sm">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                                    <Icon name="Code2" size={20} className="text-purple-500" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[#1E293B]">Embed Chatbot on Your Website</h3>
                                    <p className="text-sm text-[#64748B]">Copy and paste this code into your website's HTML, just before the closing &lt;/body&gt; tag.</p>
                                </div>
                            </div>

                            {/* Steps */}
                            <div className="space-y-5">

                                {/* Step 1 */}
                                <div className="flex gap-4 p-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                                    <div className="w-7 h-7 rounded-full bg-[#3B82F6] text-white flex items-center justify-center text-sm font-bold flex-shrink-0">1</div>
                                    <div>
                                        <p className="text-sm font-bold text-[#1E293B] mb-1">Create an API Key</p>
                                        <p className="text-xs text-[#64748B]">Go to the <button onClick={() => setActiveTab('apikeys')} className="text-blue-500 font-semibold underline">API Keys</button> tab and generate a key for this project.</p>
                                    </div>
                                </div>

                                {/* Step 2 */}
                                <div className="flex gap-4 p-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                                    <div className="w-7 h-7 rounded-full bg-[#3B82F6] text-white flex items-center justify-center text-sm font-bold flex-shrink-0">2</div>
                                    <div>
                                        <p className="text-sm font-bold text-[#1E293B] mb-1">Add your domain to the whitelist</p>
                                        <p className="text-xs text-[#64748B]">Go to the <button onClick={() => setActiveTab('domains')} className="text-blue-500 font-semibold underline">Domain Whitelist</button> tab and add your website's domain.</p>
                                    </div>
                                </div>

                                {/* Step 3: Optional Group Selection */}
                                <div className="flex gap-4 p-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                                    <div className="w-7 h-7 rounded-full bg-[#3B82F6] text-white flex items-center justify-center text-sm font-bold flex-shrink-0">3</div>
                                    <div className="flex-1">
                                        <p className="text-sm font-bold text-[#1E293B] mb-1">Select Expertise Group (Optional)</p>
                                        <p className="text-xs text-[#64748B] mb-3">Target this script to a specific team (e.g. Sales or Support).</p>
                                        <select
                                            value={selectedGroupId}
                                            onChange={(e) => setSelectedGroupId(e.target.value)}
                                            className="w-full max-w-sm px-4 py-2 bg-white border border-[#E2E8F0] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        >
                                            <option value="">Default (Auto-route by Intent)</option>
                                            {groups.map(g => (
                                                <option key={g.id} value={g.id}>{g.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Step 4 */}
                                <div className="flex gap-4 p-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
                                    <div className="w-7 h-7 rounded-full bg-[#3B82F6] text-white flex items-center justify-center text-sm font-bold flex-shrink-0">4</div>
                                    <div className="flex-1">
                                        <p className="text-sm font-bold text-[#1E293B] mb-2">Copy the embed code below and paste it in your website's HTML</p>
                                        <div className="bg-[#0F172A] rounded-xl p-4 relative">
                                            <pre className="text-[#A5F3FC] text-xs overflow-x-auto whitespace-pre-wrap break-all">
                                                {`<!-- Add this before </body> on your website -->
${getEmbedSnippet()}`}
                                            </pre>
                                            <button
                                                onClick={() => copySnippet(getEmbedSnippet())}
                                                className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs rounded-lg transition-all"
                                            >
                                                <Icon name={copied ? 'Check' : 'Copy'} size={13} />
                                                {copied ? 'Copied!' : 'Copy'}
                                            </button>
                                        </div>
                                        <p className="text-xs text-[#94A3B8] mt-2 flex items-center gap-1">
                                            <Icon name="Info" size={12} />
                                            Replace <code className="bg-[#F1F5F9] px-1 rounded">YOUR_API_KEY_HERE</code> with the actual key from the API Keys tab.
                                        </p>
                                    </div>
                                </div>

                                {/* How it works */}
                                <div className="p-5 border border-[#E2E8F0] rounded-xl">
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#94A3B8] mb-3">How it Works</p>
                                    <div className="grid grid-cols-3 gap-3 text-center text-xs">
                                        {[
                                            { icon: 'Code2', label: 'Script loads', desc: 'Floating chat button appears on your site' },
                                            { icon: 'MessageCircle', label: 'Visitor chats', desc: 'AI routes to the right agent automatically' },
                                            { icon: 'Users', label: 'Lead captured', desc: 'You see it instantly in your dashboard' },
                                        ].map((item, i) => (
                                            <div key={i} className="p-3 bg-[#F8FAFC] rounded-xl">
                                                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-2">
                                                    <Icon name={item.icon} size={15} className="text-blue-600" />
                                                </div>
                                                <p className="font-bold text-[#1E293B] mb-0.5">{item.label}</p>
                                                <p className="text-[#94A3B8]">{item.desc}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </main>
        </div>
    );
};

export default SecuritySettings;
