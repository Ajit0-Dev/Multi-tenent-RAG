import React, { useState, useEffect } from 'react';
import Header from 'components/ui/Header';
import Sidebar from 'components/ui/Sidebar';
import Icon from 'components/AppIcon';
import { apiService } from 'services/apiService';
import { motion } from 'framer-motion';

const fadeInUp = {
    hidden: { opacity: 0, y: 20 },
    visible: (i = 0) => ({
        opacity: 1,
        y: 0,
        transition: { delay: i * 0.1, duration: 0.35, ease: [0.4, 0, 0.2, 1] }
    })
};

const AIConfiguration = () => {
    const [config, setConfig] = useState({
        provider_name: 'Groq',
        llm_model: 'llama-3.1-8b-instant',
        api_key: '',
        embedding_provider: 'local',
        embedding_model: 'sentence-transformers/all-MiniLM-L6-v2',
        embedding_api_key: '',
        system_prompt: '',
        temperature: 7,
        max_tokens: 1024
    });
    const [selectedProvider, setSelectedProvider] = useState('Groq');
    const [selectedEmbeddingProvider, setSelectedEmbeddingProvider] = useState('local');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => {
        fetchConfig();
    }, []);

    const fetchConfig = async () => {
        try {
            const data = await apiService.getAIConfig();
            if (data) {
                const standardEmbeddingProviders = ['local', 'openai', 'huggingface'];
                const isOtherEmbedding = !standardEmbeddingProviders.includes(data.embedding_provider);

                setSelectedProvider(isOther ? 'Other' : data.provider_name);
                setSelectedEmbeddingProvider(isOtherEmbedding ? 'Other' : data.embedding_provider);
                setConfig({
                    ...data,
                    api_key: data.api_key || '',
                    embedding_api_key: data.embedding_api_key || ''
                });
            }
        } catch (error) {
            console.error('Failed to fetch AI configuration:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage({ type: '', text: '' });

        // Prepare data
        const finalConfig = { ...config };
        if (selectedProvider !== 'Other') {
            finalConfig.provider_name = selectedProvider;
        }
        if (selectedEmbeddingProvider !== 'Other') {
            finalConfig.embedding_provider = selectedEmbeddingProvider;
        }

        try {
            await apiService.saveAIConfig(finalConfig);
            setMessage({ type: 'success', text: 'Configuration saved successfully!' });
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to save configuration.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleProviderToggle = (e) => {
        const value = e.target.value;
        setSelectedProvider(value);
        if (value !== 'Other') {
            setConfig(prev => ({ ...prev, provider_name: value }));
        }
    };

    const handleEmbeddingProviderToggle = (e) => {
        const value = e.target.value;
        setSelectedEmbeddingProvider(value);
        if (value !== 'Other') {
            setConfig(prev => ({ ...prev, embedding_provider: value }));
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setConfig(prev => ({
            ...prev,
            [name]: name === 'temperature' || name === 'max_tokens' ? parseInt(value) : value
        }));
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F8FAFC]">
                <Header />
                <Sidebar />
                <div className="ml-[260px] pt-20 px-8 flex justify-center">
                    <div className="w-8 h-8 border-2 border-[#3B82F6] border-t-transparent rounded-full animate-spin"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC]">
            <Header />
            <Sidebar />

            <main className="ml-[260px] pt-16 min-h-screen">
                <div className="max-w-[800px] mx-auto px-8 py-10">

                    <motion.div initial="hidden" animate="visible" variants={fadeInUp} className="mb-8">
                        <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight mb-2">AI Configuration Control Center</h1>
                        <p className="text-[#64748B] text-sm">Fine-tune your Virtual Assistant's brain, models, and API parameters.</p>
                    </motion.div>

                    <form onSubmit={handleSave} className="space-y-6">
                        {/* Section: LLM Model */}
                        <motion.div custom={1} initial="hidden" animate="visible" variants={fadeInUp} className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-[#EFF6FF] rounded-xl flex items-center justify-center">
                                    <Icon name="Cpu" size={20} className="text-[#3B82F6]" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-[#0F172A]">LLM Settings</h2>
                                    <p className="text-xs text-[#64748B]">Configure the primary language model.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-[#344054]">Provider</label>
                                    <select
                                        value={selectedProvider}
                                        onChange={handleProviderToggle}
                                        className="w-full bg-[#F9FAFB] border border-[#D0D5DD] rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all"
                                    >
                                        <option value="Groq">Groq (Fastest)</option>
                                        <option value="OpenAI">OpenAI (High Quality)</option>
                                        <option value="Anthropic">Anthropic (Claude)</option>
                                        <option value="Other">Other (Custom)</option>
                                    </select>
                                </div>

                                {selectedProvider === 'Other' && (
                                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-2">
                                        <label className="text-sm font-semibold text-[#344054]">Custom Provider Name</label>
                                        <input
                                            type="text"
                                            name="provider_name"
                                            value={config.provider_name}
                                            onChange={handleChange}
                                            placeholder="Enter provider name"
                                            className="w-full bg-[#F9FAFB] border border-[#D0D5DD] rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all"
                                        />
                                    </motion.div>
                                )}

                                <div className={`${selectedProvider === 'Other' ? 'md:col-span-2' : ''} space-y-2`}>
                                    <label className="text-sm font-semibold text-[#344054]">Model</label>
                                    <input
                                        type="text"
                                        name="llm_model"
                                        value={config.llm_model}
                                        onChange={handleChange}
                                        placeholder="e.g. llama-3.1-8b-instant"
                                        className="w-full bg-[#F9FAFB] border border-[#D0D5DD] rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all"
                                    />
                                </div>

                                <div className="md:col-span-2 space-y-2">
                                    <label className="text-sm font-semibold text-[#344054]">API Key</label>
                                    <input
                                        type="password"
                                        name="api_key"
                                        value={config.api_key}
                                        onChange={handleChange}
                                        placeholder="Enter your API Key"
                                        className="w-full bg-[#F9FAFB] border border-[#D0D5DD] rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all font-mono"
                                    />
                                    <p className="text-[10px] text-[#94A3B8]">Your key is stored securely in the database.</p>
                                </div>
                            </div>
                        </motion.div>

                        {/* Section: Persona & Prompt */}
                        <motion.div custom={2} initial="hidden" animate="visible" variants={fadeInUp} className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-[#F0FDF4] rounded-xl flex items-center justify-center">
                                    <Icon name="Users" size={20} className="text-[#22C55E]" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-[#0F172A]">AI Persona</h2>
                                    <p className="text-xs text-[#64748B]">Define how the assistant should behave.</p>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-[#344054]">System Prompt</label>
                                <textarea
                                    name="system_prompt"
                                    value={config.system_prompt}
                                    onChange={handleChange}
                                    rows={4}
                                    className="w-full bg-[#F9FAFB] border border-[#D0D5DD] rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all leading-relaxed"
                                    placeholder="You are a helpful assistant..."
                                />
                            </div>
                        </motion.div>

                        {/* Section: Embedding & Vector Settings */}
                        <motion.div custom={2.5} initial="hidden" animate="visible" variants={fadeInUp} className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-[#EEF2FF] rounded-xl flex items-center justify-center">
                                    <Icon name="Database" size={20} className="text-[#6366F1]" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-[#0F172A]">Embedding & Vector Settings</h2>
                                    <p className="text-xs text-[#64748B]">Configure how documents are understood and searched.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-[#344054]">Embedding Provider</label>
                                    <select
                                        name="embedding_provider"
                                        value={selectedEmbeddingProvider}
                                        onChange={handleEmbeddingProviderToggle}
                                        className="w-full bg-[#F9FAFB] border border-[#D0D5DD] rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all"
                                    >
                                        <option value="local">Local (HuggingFace - CPU)</option>
                                        <option value="openai">OpenAI (Requires API Key)</option>
                                        <option value="huggingface">HuggingFace API</option>
                                        <option value="Other">Other (Custom)</option>
                                    </select>
                                </div>

                                {selectedEmbeddingProvider === 'Other' && (
                                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-2">
                                        <label className="text-sm font-semibold text-[#344054]">Custom Embedding Provider</label>
                                        <input
                                            type="text"
                                            name="embedding_provider"
                                            value={config.embedding_provider}
                                            onChange={handleChange}
                                            placeholder="Enter provider name"
                                            className="w-full bg-[#F9FAFB] border border-[#D0D5DD] rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all"
                                        />
                                    </motion.div>
                                )}

                                <div className={`${selectedEmbeddingProvider === 'Other' ? 'md:col-span-2' : ''} space-y-2`}>
                                    <label className="text-sm font-semibold text-[#344054]">Embedding Model</label>
                                    <input
                                        type="text"
                                        name="embedding_model"
                                        value={config.embedding_model}
                                        onChange={handleChange}
                                        placeholder="e.g. sentence-transformers/all-MiniLM-L6-v2"
                                        className="w-full bg-[#F9FAFB] border border-[#D0D5DD] rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all"
                                    />
                                </div>

                                {selectedEmbeddingProvider !== 'local' && (
                                    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="md:col-span-2 space-y-2">
                                        <label className="text-sm font-semibold text-[#344054]">Embedding API Key</label>
                                        <input
                                            type="password"
                                            name="embedding_api_key"
                                            value={config.embedding_api_key}
                                            onChange={handleChange}
                                            placeholder="Enter API Key for embeddings"
                                            className="w-full bg-[#F9FAFB] border border-[#D0D5DD] rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all font-mono"
                                        />
                                        <p className="text-[10px] text-[#94A3B8]">Dedicated key for vector generation.</p>
                                    </motion.div>
                                )}
                            </div>
                            <p className="mt-4 text-[11px] text-[#94A3B8] italic">
                                Note: Changing embedding settings will only affect new document uploads. Existing vectors will remain in the previous format.
                            </p>
                        </motion.div>

                        {/* Section: Advanced Stats */}
                        <motion.div custom={3} initial="hidden" animate="visible" variants={fadeInUp} className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-10 h-10 bg-[#FFFBEB] rounded-xl flex items-center justify-center">
                                    <Icon name="Sliders" size={20} className="text-[#D97706]" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-[#0F172A]">Parameters</h2>
                                    <p className="text-xs text-[#64748B]">Tweak the AI generation engine.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center">
                                        <label className="text-sm font-semibold text-[#344054]">Temperature</label>
                                        <span className="text-xs font-bold text-[#3B82F6]">{config.temperature / 10}</span>
                                    </div>
                                    <input
                                        type="range"
                                        name="temperature"
                                        min="0"
                                        max="10"
                                        step="1"
                                        value={config.temperature}
                                        onChange={handleChange}
                                        className="w-full h-1.5 bg-[#F2F4F7] rounded-lg appearance-none cursor-pointer accent-[#3B82F6]"
                                    />
                                    <div className="flex justify-between text-[10px] text-[#94A3B8]">
                                        <span>Logical</span>
                                        <span>Creative</span>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-[#344054]">Max Tokens</label>
                                    <input
                                        type="number"
                                        name="max_tokens"
                                        value={config.max_tokens}
                                        onChange={handleChange}
                                        className="w-full bg-[#F9FAFB] border border-[#D0D5DD] rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#3B82F6]/10 focus:border-[#3B82F6] transition-all"
                                    />
                                </div>
                            </div>
                        </motion.div>

                        {message.text && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className={`p-4 rounded-xl text-sm font-medium ${message.type === 'success' ? 'bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]' : 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]'}`}
                            >
                                <div className="flex items-center gap-2">
                                    <Icon name={message.type === 'success' ? 'CheckCircle' : 'AlertCircle'} size={18} />
                                    <span>{message.text}</span>
                                </div>
                            </motion.div>
                        )}

                        <motion.div custom={4} initial="hidden" animate="visible" variants={fadeInUp} className="flex justify-end gap-3 pt-4">
                            <button
                                type="button"
                                onClick={fetchConfig}
                                className="px-6 py-2.5 bg-white border border-[#D0D5DD] text-[#344054] text-sm font-semibold rounded-xl hover:bg-[#F9FAFB] transition-all"
                            >
                                Reset
                            </button>
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="px-8 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-xl transition-all shadow-sm flex items-center gap-2 disabled:opacity-70"
                            >
                                {isSaving ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                ) : (
                                    <Icon name="Save" size={18} />
                                )}
                                <span>Save Configuration</span>
                            </button>
                        </motion.div>
                    </form>
                </div>
            </main>
        </div>
    );
};

export default AIConfiguration;
