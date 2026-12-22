import React, { useState, useEffect } from 'react';
import Icon from 'components/AppIcon';
import { apiService } from 'services/apiService';
import { motion, AnimatePresence } from 'framer-motion';
import QuestionBuilder from './QuestionBuilder';
import enhancedVoiceService from 'services/enhancedVoiceService';


const COLOR_PRESETS = [
    '#3B82F6', '#8B5CF6', '#EC4899', '#EF4444', '#F59E0B',
    '#22C55E', '#14B8A6', '#06B6D4', '#6366F1', '#0F172A',
];

const AgentFormModal = ({ isOpen, onClose, agent = null, onSave }) => {
    const isEdit = Boolean(agent);
    const [projects, setProjects] = useState([]);
    const [voices, setVoices] = useState([]);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState('persona');

    const [form, setForm] = useState({
        name: '',
        description: '',
        system_prompt: '',
        intent_keywords: '',
        greeting_message: '',
        color_scheme: '#3B82F6',
        image_url: '',
        voice_id: 'en-US-AriaNeural',
        status: 'draft',
        project_ids: [],
        questions: [],
        sub_title: '',
        business_goal: '',
        proactive_trigger_seconds: 30,
        escalation_after_messages: 4,
        tts_volume: 1.0,
        is_online: true,
        max_capacity: 5,
    });


    useEffect(() => {
        if (isOpen) {
            loadProjects();
            loadVoices();
            if (agent) {
                setForm({
                    name: agent.name || '',
                    description: agent.description || '',
                    system_prompt: agent.system_prompt || '',
                    intent_keywords: agent.intent_keywords || '',
                    greeting_message: agent.greeting_message || '',
                    color_scheme: agent.color_scheme || '#3B82F6',
                    image_url: agent.image_url || '',
                    voice_id: agent.voice_id || '',
                    status: agent.status || 'draft',
                    project_ids: agent.project_ids || [],
                    questions: agent.questions || [],
                    sub_title: agent.sub_title || '',
                    business_goal: agent.business_goal || '',
                    proactive_trigger_seconds: agent.proactive_trigger_seconds || 30,
                    escalation_after_messages: agent.escalation_after_messages || 4,
                    tts_volume: agent.tts_volume || 1.0,
                    is_online: agent.is_online !== undefined ? agent.is_online : true,
                    max_capacity: agent.max_capacity || 5,
                });
            } else {
                setForm({
                    name: '', description: '', system_prompt: '', intent_keywords: '', greeting_message: '',
                    color_scheme: '#3B82F6', image_url: '', voice_id: '', status: 'draft',
                    tts_rate: 1.0, tts_pitch: 1.0, tts_volume: 1.0,
                    is_online: true, max_capacity: 5,
                });
            }

            setActiveTab('persona');
        }
    }, [isOpen, agent]);

    const loadProjects = async () => {
        try {
            const data = await apiService.getProjects();
            setProjects(data);
        } catch (error) {
            console.error('Failed to load projects:', error);
        }
    };

    const loadVoices = async () => {
        try {
            const data = await apiService.getVoices();
            setVoices(data);
        } catch (error) {
            console.error('Failed to load voices:', error);
        }
    };

    const updateForm = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));
    };

    const toggleProject = (projectId) => {
        setForm(prev => ({
            ...prev,
            project_ids: prev.project_ids.includes(projectId)
                ? prev.project_ids.filter(id => id !== projectId)
                : [...prev.project_ids, projectId]
        }));
    };

    const handlePreviewVoice = async () => {
        if (!form.voice_id) return;
        try {
            const previewText = form.greeting_message || `Hello! I am ${form.name || 'your assistant'}. This is how I sound with your current settings.`;
            await enhancedVoiceService.speak(previewText, {
                voice: form.voice_id,
                rate: form.tts_rate,
                pitch: form.tts_pitch,
                volume: form.tts_volume
            });
        } catch (error) {
            console.error('Voice preview failed:', error);
        }
    };


    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name.trim()) return;
        try {
            setSaving(true);
            if (isEdit) {
                await apiService.updateAgent(agent.id, form);
            } else {
                await apiService.createAgent(form);
            }
            onSave();
            onClose();
        } catch (error) {
            console.error('Failed to save agent:', error);
        } finally {
            setSaving(false);
        }
    };

    const tabs = [
        { id: 'identity', label: 'Identity', icon: 'Building2' },
        { id: 'communicator', label: 'Communicator', icon: 'MessageSquare' },
        { id: 'voice', label: 'Voice & Audio', icon: 'Mic' },
        { id: 'behavior', label: 'Behavior', icon: 'Settings2' },
        { id: 'appearance', label: 'Appearance', icon: 'Palette' },
        { id: 'projects', label: 'Knowledge', icon: 'FolderOpen' },
        { id: 'questions', label: 'Questions', icon: 'HelpCircle' },
    ];


    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
                onClick={onClose}
            >
                <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />

                <motion.div
                    initial={{ scale: 0.95, opacity: 0.5 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                    className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
                        <div className="flex items-center gap-3">
                            <div
                                className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                                style={{ backgroundColor: form.color_scheme }}
                            >
                                {form.name?.charAt(0)?.toUpperCase() || 'A'}
                            </div>
                            <h2 className="text-lg font-bold text-[#0F172A]">
                                {isEdit ? 'Edit Agent' : 'Create Agent'}
                            </h2>
                        </div>
                        <button onClick={onClose} className="p-2 text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg transition-colors">
                            <Icon name="X" size={20} />
                        </button>
                    </div>

                    {/* Tabs */}
                    <div className="flex items-center gap-1 px-6 py-2 border-b border-[#F1F5F9] overflow-x-auto">
                        {tabs.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${activeTab === tab.id
                                    ? 'bg-[#EFF6FF] text-[#3B82F6]'
                                    : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                                    }`}
                            >
                                <Icon name={tab.icon} size={14} />
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Form Content */}
                    <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5">

                        {/* ========== IDENTITY TAB ========== */}
                        {activeTab === 'identity' && (
                            <div className="space-y-5">
                                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 mb-2">
                                    <p className="text-xs text-blue-700 font-medium">🏢 Set up your company's chatbot identity. This is how your bot introduces itself to visitors.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Agent / Bot Name *</label>
                                    <input type="text" value={form.name} onChange={(e) => updateForm('name', e.target.value)} required
                                        placeholder="e.g., TechCorp Assistant, Sales Bot, Support Agent"
                                        className="w-full px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6]" />
                                    <p className="text-[11px] text-[#94A3B8] mt-1">This name is shown in the chatbot header.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Bot Status Line (Subtitle)</label>
                                    <input type="text" value={form.sub_title} onChange={(e) => updateForm('sub_title', e.target.value)}
                                        placeholder="e.g., Online | Here to help  •  Available 24/7"
                                        className="w-full px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6]" />
                                    <p className="text-[11px] text-[#94A3B8] mt-1">Small text shown below the bot name in the chat window header.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Welcome Message</label>
                                    <textarea value={form.greeting_message} onChange={(e) => updateForm('greeting_message', e.target.value)}
                                        placeholder={'e.g., Hello! 👋 I\'m the TechCorp Assistant. How can I help you today?'} rows={3}
                                        className="w-full px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] resize-none" />
                                    <p className="text-[11px] text-[#94A3B8] mt-1">First message the user sees when the chatbot opens.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">About This Bot (Internal Description)</label>
                                    <textarea value={form.description} onChange={(e) => updateForm('description', e.target.value)}
                                        placeholder="e.g., Sales bot for TechCorp India. Handles new client inquiries." rows={2}
                                        className="w-full px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] resize-none" />
                                    <p className="text-[11px] text-[#94A3B8] mt-1">Internal note for your team only — not shown to users.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Status</label>
                                    <div className="flex items-center gap-3">
                                        {['draft', 'active', 'inactive'].map(s => (
                                            <button key={s} type="button" onClick={() => updateForm('status', s)}
                                                className={`px-4 py-2 text-xs font-semibold rounded-lg capitalize transition-all ${form.status === s
                                                    ? s === 'active' ? 'bg-[#22C55E] text-white' : s === 'inactive' ? 'bg-[#F59E0B] text-white' : 'bg-[#64748B] text-white'
                                                    : 'bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0]'
                                                    }`}
                                            >
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ========== COMMUNICATOR TAB ========== */}
                        {activeTab === 'communicator' && (
                            <div className="space-y-5">
                                <div className="bg-purple-50 border border-purple-100 rounded-xl p-3 mb-2">
                                    <p className="text-xs text-purple-700 font-medium">🤖 Define how the AI behaves as your company's representative. The more details you provide, the smarter the bot becomes.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Bot's Role & Personality</label>
                                    <textarea value={form.system_prompt} onChange={(e) => updateForm('system_prompt', e.target.value)}
                                        placeholder={"e.g., You are the friendly sales assistant for TechCorp India. You are professional, warm, and knowledgeable about IT services. You represent the company honestly and never make up information."} rows={4}
                                        className="w-full px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] resize-none" />
                                    <p className="text-[11px] text-[#94A3B8] mt-1">Describe your bot's tone and role in plain language. Think of this as your bot's "job description".</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Business Goal (What should the bot achieve?)</label>
                                    <textarea value={form.business_goal} onChange={(e) => updateForm('business_goal', e.target.value)}
                                        placeholder={"e.g., The primary goal is to understand the visitor's project needs and guide qualified leads to book a consultation with our team."} rows={3}
                                        className="w-full px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6] resize-none" />
                                    <p className="text-[11px] text-[#94A3B8] mt-1">The AI uses this as its strategic mission. Be specific about what success looks like.</p>
                                </div>
                            </div>
                        )}


                        {/* ========== BEHAVIOR TAB ========== */}
                        {activeTab === 'behavior' && (
                            <div className="space-y-5">
                                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 mb-2">
                                    <p className="text-xs text-amber-700 font-medium">⚙️ Control when the chatbot appears and when it offers to connect the user to your team.</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Auto Pop-up After (seconds)</label>
                                        <input type="number" min="0" value={form.proactive_trigger_seconds} onChange={(e) => updateForm('proactive_trigger_seconds', parseInt(e.target.value) || 0)}
                                            className="w-full px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6]" />
                                        <p className="text-[11px] text-[#94A3B8] mt-1">Set 0 to disable. 10-30 seconds is ideal.</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Offer Executive After (messages)</label>
                                        <input type="number" min="1" max="20" value={form.escalation_after_messages} onChange={(e) => updateForm('escalation_after_messages', parseInt(e.target.value) || 4)}
                                            className="w-full px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6]" />
                                        <p className="text-[11px] text-[#94A3B8] mt-1">After this many replies, bot offers a human connection.</p>
                                    </div>
                                </div>

                                {/* Visual Timeline Preview */}
                                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                                    <p className="text-xs font-bold text-[#64748B] uppercase tracking-wider mb-3">Conversation Timeline Preview</p>
                                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                                        <div className="flex flex-col items-center gap-1">
                                            <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-[10px]">0s</div>
                                            <span className="text-center text-[10px]">Page opens</span>
                                        </div>
                                        <div className="flex-1 h-[2px] bg-gradient-to-r from-blue-200 to-purple-200 rounded" />
                                        <div className="flex flex-col items-center gap-1">
                                            <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-[10px]">{form.proactive_trigger_seconds}s</div>
                                            <span className="text-center text-[10px]">Bot pops up</span>
                                        </div>
                                        <div className="flex-1 h-[2px] bg-gradient-to-r from-purple-200 to-amber-200 rounded" />
                                        <div className="flex flex-col items-center gap-1">
                                            <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 font-bold text-[10px]">+{form.escalation_after_messages}</div>
                                            <span className="text-center text-[10px]">Executive offer</span>
                                        </div>
                                        <div className="flex-1 h-[2px] bg-gradient-to-r from-amber-200 to-green-200 rounded" />
                                        <div className="flex flex-col items-center gap-1">
                                            <div className="w-7 h-7 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold text-[10px]">✓</div>
                                            <span className="text-center text-[10px]">Lead captured</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-[#F1F5F9] space-y-4">
                                    <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Real-time Availability</h3>
                                    <div className="flex items-center justify-between p-4 bg-white border border-[#E2E8F0] rounded-xl">
                                        <div>
                                            <p className="text-sm font-semibold text-[#0F172A]">Online Status</p>
                                            <p className="text-xs text-[#64748B]">Set agent as available to take new chats.</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => updateForm('is_online', !form.is_online)}
                                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${form.is_online ? 'bg-green-500' : 'bg-slate-300'}`}
                                        >
                                            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.is_online ? 'translate-x-6' : 'translate-x-1'}`} />
                                        </button>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-[#0F172A] mb-1.5 flex items-center justify-between">
                                            <span>Max Chat Capacity</span>
                                            <span className="text-xs font-bold text-blue-600">{form.max_capacity} chats</span>
                                        </label>
                                        <input
                                            type="range" min="1" max="20" step="1"
                                            value={form.max_capacity}
                                            onChange={(e) => updateForm('max_capacity', parseInt(e.target.value))}
                                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                        />
                                        <p className="text-[11px] text-[#94A3B8] mt-1">Maximum number of active chats this agent can handle simultaneously.</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* APPEARANCE TAB */}
                        {activeTab === 'appearance' && (
                            <div className="space-y-5">
                                <div>
                                    <label className="block text-sm font-semibold text-[#0F172A] mb-2">Color Scheme</label>
                                    <div className="flex items-center gap-3 flex-wrap">
                                        {COLOR_PRESETS.map(color => (
                                            <button key={color} type="button" onClick={() => updateForm('color_scheme', color)}
                                                className={`w-9 h-9 rounded-xl transition-all ${form.color_scheme === color ? 'ring-2 ring-offset-2 ring-[#3B82F6] scale-110' : 'hover:scale-105'}`}
                                                style={{ backgroundColor: color }}
                                            />
                                        ))}
                                        <input type="color" value={form.color_scheme} onChange={(e) => updateForm('color_scheme', e.target.value)}
                                            className="w-9 h-9 rounded-xl cursor-pointer border-0 p-0" title="Custom color" />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-[#0F172A] mb-1.5">Image URL (Avatar)</label>
                                    <input type="text" value={form.image_url} onChange={(e) => updateForm('image_url', e.target.value)}
                                        placeholder="https://example.com/avatar.png"
                                        className="w-full px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6]" />
                                </div>
                                {/* Preview */}
                                <div className="border border-[#E2E8F0] rounded-xl p-4 bg-[#F8FAFC]">
                                    <p className="text-xs font-semibold text-[#94A3B8] mb-3 uppercase tracking-wide">Preview</p>
                                    <div className="flex items-center gap-3">
                                        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                                            style={{ backgroundColor: form.color_scheme }}>
                                            {form.image_url ? (
                                                <img src={form.image_url} alt="avatar" className="w-full h-full rounded-xl object-cover" onError={(e) => e.target.style.display = 'none'} />
                                            ) : form.name?.charAt(0)?.toUpperCase() || 'A'}
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-[#0F172A]">{form.name || 'Agent Name'}</p>
                                            <p className="text-xs text-[#64748B]">{form.description || 'Agent description'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* VOICE TAB */}
                        {activeTab === 'voice' && (
                            <div className="space-y-6">
                                <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 mb-2">
                                    <p className="text-xs text-indigo-700 font-medium">🔊 Customizing how your agent sounds. You can select a voice and fine-tune its speed and pitch.</p>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-[#0F172A] mb-2 text-indigo-600">Primary Voice</label>
                                    <div className="flex gap-3">
                                        <select value={form.voice_id} onChange={(e) => updateForm('voice_id', e.target.value)}
                                            className="flex-1 px-4 py-2.5 text-sm border border-[#E2E8F0] rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#3B82F6]">
                                            <option value="">None (Text only)</option>
                                            {[...new Set(voices.map(v => v.locale))].sort().map(locale => (
                                                <optgroup key={locale} label={locale}>
                                                    {voices.filter(v => v.locale === locale).map(v => (
                                                        <option key={v.id} value={v.id}>{v.name} ({v.gender})</option>
                                                    ))}
                                                </optgroup>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            onClick={handlePreviewVoice}
                                            disabled={!form.voice_id}
                                            className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                                            title="Click to hear how the agent sounds"
                                        >
                                            <Icon name="Volume2" size={18} />
                                            <span>Listen</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-6 pt-2">
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center">
                                            <label className="text-sm font-semibold text-[#475569]">Speech Speed (Rate)</label>
                                            <span className="text-xs font-bold bg-indigo-100 text-indigo-700 px-2 py-1 rounded-md">{form.tts_rate}x</span>
                                        </div>
                                        <input
                                            type="range" min="0.5" max="2.0" step="0.1"
                                            value={form.tts_rate}
                                            onChange={(e) => updateForm('tts_rate', parseFloat(e.target.value))}
                                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                        />
                                        <div className="flex justify-between text-[10px] text-[#94A3B8] font-bold uppercase tracking-tighter">
                                            <span>Slow</span>
                                            <span>Normal</span>
                                            <span>Fast</span>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center">
                                            <label className="text-sm font-semibold text-[#475569]">Voice Pitch</label>
                                            <span className="text-xs font-bold bg-indigo-100 text-indigo-700 px-2 py-1 rounded-md">{form.tts_pitch}x</span>
                                        </div>
                                        <input
                                            type="range" min="0.5" max="2.0" step="0.1"
                                            value={form.tts_pitch}
                                            onChange={(e) => updateForm('tts_pitch', parseFloat(e.target.value))}
                                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                        />
                                        <div className="flex justify-between text-[10px] text-[#94A3B8] font-bold uppercase tracking-tighter">
                                            <span>Deep</span>
                                            <span>Normal</span>
                                            <span>High</span>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center">
                                            <label className="text-sm font-semibold text-[#475569]">Volume Level</label>
                                            <span className="text-xs font-bold bg-indigo-100 text-indigo-700 px-2 py-1 rounded-md">{Math.round(form.tts_volume * 100)}%</span>
                                        </div>
                                        <input
                                            type="range" min="0.0" max="1.0" step="0.1"
                                            value={form.tts_volume}
                                            onChange={(e) => updateForm('tts_volume', parseFloat(e.target.value))}
                                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                                        />
                                        <div className="flex justify-between text-[10px] text-[#94A3B8] font-bold uppercase tracking-tighter">
                                            <span>Quiet</span>
                                            <span>Muted</span>
                                            <span>Loud</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}


                        {/* PROJECTS TAB */}
                        {activeTab === 'projects' && (
                            <div className="space-y-4">
                                <p className="text-sm text-[#64748B]">Select which projects this agent can access for RAG context:</p>
                                {projects.length === 0 ? (
                                    <div className="text-center py-8 border-2 border-dashed border-[#E2E8F0] rounded-xl">
                                        <Icon name="FolderOpen" size={28} className="text-[#94A3B8] mx-auto mb-2" />
                                        <p className="text-sm text-[#64748B]">No projects available</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2 max-h-64 overflow-y-auto">
                                        {projects.map(p => (
                                            <label key={p.id}
                                                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${form.project_ids.includes(p.id)
                                                    ? 'border-[#3B82F6] bg-[#EFF6FF]'
                                                    : 'border-[#E2E8F0] hover:border-[#93C5FD] hover:bg-[#F8FAFC]'
                                                    }`}
                                            >
                                                <input type="checkbox" checked={form.project_ids.includes(p.id)}
                                                    onChange={() => toggleProject(p.id)}
                                                    className="w-4 h-4 rounded border-[#CBD5E1] text-[#3B82F6] focus:ring-[#3B82F6]/20" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-semibold text-[#0F172A] truncate">{p.name}</p>
                                                    <p className="text-xs text-[#94A3B8] truncate">{p.description || 'No description'}</p>
                                                </div>
                                                <span className="text-[11px] text-[#64748B] bg-[#F1F5F9] px-2 py-0.5 rounded-full">{p.document_count || 0} docs</span>
                                            </label>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* QUESTIONS TAB */}
                        {activeTab === 'questions' && (
                            <QuestionBuilder questions={form.questions} onChange={(q) => updateForm('questions', q)} />
                        )}
                    </form>

                    {/* Footer */}
                    <div className="flex items-center justify-between px-6 py-4 border-t border-[#E2E8F0] bg-[#FAFBFC]">
                        <button type="button" onClick={onClose}
                            className="px-5 py-2.5 text-sm font-semibold text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-xl transition-colors">
                            Cancel
                        </button>
                        <button onClick={handleSubmit} disabled={!form.name.trim() || saving}
                            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white rounded-xl transition-all disabled:opacity-50 hover:opacity-90"
                            style={{ backgroundColor: form.color_scheme }}>
                            {saving && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                            {isEdit ? 'Update Agent' : 'Create Agent'}
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};

export default AgentFormModal;
