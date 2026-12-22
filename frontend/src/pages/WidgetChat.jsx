import React, { useState, useEffect, useRef } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const WidgetChat = () => {
    const params = new URLSearchParams(window.location.search);
    const apiKey = params.get('apiKey') || '';
    const sessionId = params.get('sessionId') || '';

    const [config, setConfig] = useState(null);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [conversationId, setConversationId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [leadForm, setLeadForm] = useState({ name: '', email: '', phone: '' });
    const [leadSubmitted, setLeadSubmitted] = useState(false);
    const messagesEndRef = useRef(null);

    useEffect(() => {
        if (!apiKey) return;
        fetch(`${API_BASE_URL}/api/external/widget-config`, {
            headers: { 'X-API-KEY': apiKey }
        })
            .then(r => r.json())
            .then(data => {
                setConfig(data);
                if (data.greeting_message) {
                    setMessages([{ role: 'assistant', content: data.greeting_message }]);
                }
            })
            .catch(err => console.error('Widget config error:', err));
    }, [apiKey]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = async () => {
        if (!input.trim() || loading) return;
        const userMsg = input.trim();
        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
        setLoading(true);

        try {
            const res = await fetch(`${API_BASE_URL}/api/external/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-API-KEY': apiKey },
                body: JSON.stringify({
                    message: userMsg,
                    history: messages.map(m => ({ role: m.role, content: m.content })),
                    session_id: sessionId,
                    conversation_id: conversationId,
                })
            });
            const data = await res.json();
            setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
            if (data.conversation_id) setConversationId(data.conversation_id);
            if (data.action === 'SHOW_FORM') setShowForm(true);
        } catch (err) {
            setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' }]);
        } finally {
            setLoading(false);
        }
    };

    const submitLead = async () => {
        try {
            await fetch(`${API_BASE_URL}/api/leads`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    conversation_id: conversationId,
                    user_data: leadForm,
                })
            });
            setLeadSubmitted(true);
            setShowForm(false);
            setMessages(prev => [...prev, { role: 'assistant', content: `Thanks ${leadForm.name}! Our team will reach out to you shortly.` }]);
        } catch (err) {
            console.error('Lead submit error:', err);
        }
    };

    const color = config?.color_scheme || '#3B82F6';
    const agentName = config?.agent_name || 'Assistant';
    const subTitle = config?.sub_title || 'Online';

    return (
        <div style={{ fontFamily: 'Inter, system-ui, sans-serif', height: '100vh', display: 'flex', flexDirection: 'column', background: '#F8FAFC' }}>
            
            {/* Header */}
            <div style={{ background: color, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                <div style={{
                    width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,0.25)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 'bold', color: '#fff', fontSize: 16, overflow: 'hidden'
                }}>
                    {config?.image_url
                        ? <img src={config.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : agentName.charAt(0).toUpperCase()}
                </div>
                <div>
                    <p style={{ margin: 0, color: '#fff', fontWeight: 700, fontSize: 14 }}>{agentName}</p>
                    <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)', fontSize: 11 }}>🟢 {subTitle}</p>
                </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {messages.map((msg, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                        <div style={{
                            maxWidth: '78%', padding: '9px 13px', borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                            background: msg.role === 'user' ? color : '#fff',
                            color: msg.role === 'user' ? '#fff' : '#1E293B',
                            fontSize: 13, lineHeight: 1.5,
                            boxShadow: '0 1px 4px rgba(0,0,0,0.08)'
                        }}>
                            {msg.content}
                        </div>
                    </div>
                ))}
                {loading && (
                    <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                        <div style={{ background: '#fff', padding: '10px 14px', borderRadius: '16px 16px 16px 4px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                            <span style={{ display: 'flex', gap: 4 }}>
                                {[0, 1, 2].map(d => (
                                    <span key={d} style={{
                                        width: 7, height: 7, borderRadius: '50%', background: color,
                                        animation: `bounce 1.2s ${d * 0.2}s infinite`
                                    }} />
                                ))}
                            </span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Lead Capture Form */}
            {showForm && !leadSubmitted && (
                <div style={{ padding: '12px', background: '#fff', borderTop: '1px solid #E2E8F0' }}>
                    <p style={{ fontSize: 13, fontWeight: 600, color: '#1E293B', marginBottom: 8 }}>Connect with our team:</p>
                    {['name', 'email', 'phone'].map(field => (
                        <input key={field} type={field === 'email' ? 'email' : 'text'}
                            placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                            value={leadForm[field]}
                            onChange={e => setLeadForm(prev => ({ ...prev, [field]: e.target.value }))}
                            style={{ width: '100%', marginBottom: 6, padding: '8px 10px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 13, boxSizing: 'border-box' }}
                        />
                    ))}
                    <button onClick={submitLead} style={{
                        width: '100%', padding: '9px', borderRadius: 8, border: 'none',
                        background: color, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer'
                    }}>Submit</button>
                </div>
            )}

            {/* Input Box */}
            <div style={{ padding: '10px 12px', background: '#fff', borderTop: '1px solid #E2E8F0', display: 'flex', gap: 8, flexShrink: 0 }}>
                <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendMessage()}
                    placeholder="Type a message..."
                    style={{ flex: 1, padding: '9px 13px', borderRadius: 20, border: '1px solid #E2E8F0', fontSize: 13, outline: 'none', background: '#F8FAFC' }}
                />
                <button onClick={sendMessage} disabled={loading || !input.trim()} style={{
                    width: 36, height: 36, borderRadius: '50%', border: 'none',
                    background: color, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                </button>
            </div>

            <style>{`
                @keyframes bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1); } }
                * { box-sizing: border-box; }
                body { margin: 0; }
                input:focus { border-color: ${color} !important; box-shadow: 0 0 0 2px ${color}22; }
            `}</style>
        </div>
    );
};

export default WidgetChat;
