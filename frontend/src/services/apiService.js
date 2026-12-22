// src/services/apiService.js
import axios from 'axios';

// Use environment variable for API base URL - FIXED
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add interceptor to include token in all requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const apiService = {
    // Check backend health
    checkHealth: async () => {
        try {
            const response = await api.get('/');
            return response.data;
        } catch (error) {
            console.error('Backend health check failed:', error);
            return { status: 'error', message: error.message };
        }
    },

    // ============= Project Management =============

    getProjects: async () => {
        try {
            const response = await api.get('/api/projects');
            return response.data;
        } catch (error) {
            console.error('Failed to fetch projects:', error);
            throw error;
        }
    },

    createProject: async (name, description) => {
        try {
            const response = await api.post('/api/projects', { name, description });
            return response.data;
        } catch (error) {
            console.error('Failed to create project:', error);
            throw error;
        }
    },

    deleteProject: async (projectId) => {
        try {
            const response = await api.delete(`/api/projects/${projectId}`);
            return response.data;
        } catch (error) {
            console.error('Failed to delete project:', error);
            throw error;
        }
    },

    updateProject: async (projectId, data) => {
        try {
            const response = await api.put(`/api/projects/${projectId}`, data);
            return response.data;
        } catch (error) {
            console.error('Failed to update project:', error);
            throw error;
        }
    },

    // ============= Document Management =============

    getDocuments: async (projectId) => {
        try {
            const endpoint = `/api/projects/${projectId}/documents`;
            const response = await api.get(endpoint);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch documents:', error);
            throw error;
        }
    },

    uploadFile: async (file, projectId, isTemporary = false) => {
        const formData = new FormData();
        formData.append('file', file);

        try {
            const endpoint = `/api/projects/${projectId}/documents?is_temporary=${isTemporary}`;
            const response = await api.post(endpoint, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            return response.data;
        } catch (error) {
            console.error('File upload failed:', error);
            throw error;
        }
    },

    cleanupTemporaryFiles: async (projectId) => {
        try {
            const response = await api.delete(`/api/projects/${projectId}/documents/cleanup-temporary`);
            return response.data;
        } catch (error) {
            console.error('Failed to cleanup temporary files:', error);
            throw error;
        }
    },

    deleteDocument: async (projectId, documentId) => {
        try {
            await api.delete(`/api/projects/${projectId}/documents/${documentId}`);
            return true;
        } catch (error) {
            console.error('Failed to delete document:', error);
            throw error;
        }
    },

    renameDocument: async (projectId, documentId, newName) => {
        try {
            const response = await api.patch(`/api/projects/${projectId}/documents/${documentId}?new_name=${encodeURIComponent(newName)}`);
            return response.data;
        } catch (error) {
            console.error('Failed to rename document:', error);
            throw error;
        }
    },

    // ============= Chat (RAG) =============

    chat: async (projectId, message, history = [], conversationId = null, agentId = null, forceNewConversation = false, fingerprint = null, groupId = null) => {
        try {
            const cleanHistory = history.map(msg => ({
                role: msg.role === 'model' || msg.role === 'ai' || msg.role === 'assistant' ? 'assistant' : 'user',
                content: msg.content || (msg.parts && msg.parts[0]?.text) || ''
            }));

            const endpoint = `/api/projects/${projectId}/chat${agentId ? `?agent_id=${agentId}` : ''}`;
            const response = await api.post(endpoint, {
                message,
                history: cleanHistory,
                conversation_id: conversationId,
                group_id: groupId,
                force_new_conversation: forceNewConversation,
                fingerprint: fingerprint
            });
            return response.data;



        } catch (error) {
            console.error('Chat request failed:', error);
            throw error;
        }
    },

    // ============= Agent Management =============

    getAgents: async () => {
        try {
            const response = await api.get('/api/agents');
            return response.data;
        } catch (error) {
            console.error('Failed to fetch agents:', error);
            throw error;
        }
    },

    getAgent: async (agentId) => {
        try {
            const response = await api.get(`/api/agents/${agentId}`);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch agent:', error);
            throw error;
        }
    },

    createAgent: async (data) => {
        try {
            const response = await api.post('/api/agents', data);
            return response.data;
        } catch (error) {
            console.error('Failed to create agent:', error);
            throw error;
        }
    },

    updateAgent: async (agentId, data) => {
        try {
            const response = await api.put(`/api/agents/${agentId}`, data);
            return response.data;
        } catch (error) {
            console.error('Failed to update agent:', error);
            throw error;
        }
    },

    deleteAgent: async (agentId) => {
        try {
            const response = await api.delete(`/api/agents/${agentId}`);
            return response.data;
        } catch (error) {
            console.error('Failed to delete agent:', error);
            throw error;
        }
    },

    copyAgent: async (agentId) => {
        try {
            const response = await api.post(`/api/agents/${agentId}/copy`);
            return response.data;
        } catch (error) {
            console.error('Failed to copy agent:', error);
            throw error;
        }
    },

    getAgentConversations: async (agentId) => {
        try {
            const response = await api.get(`/api/agents/${agentId}/conversations`);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch agent conversations:', error);
            throw error;
        }
    },

    // ============= Agent Group Management =============

    getAgentGroups: async () => {
        try {
            const response = await api.get('/api/agents/groups');
            return response.data;
        } catch (error) {
            console.error('Failed to get agent groups:', error);
            throw error;
        }
    },
    getAgentGroup: async (groupId) => {
        try {
            const response = await api.get(`/api/agents/groups/${groupId}`);
            return response.data;
        } catch (error) {
            console.error('Failed to get agent group details:', error);
            throw error;
        }
    },

    createAgentGroup: async (data) => {
        try {
            const response = await api.post('/api/agents/groups', data);
            return response.data;
        } catch (error) {
            console.error('Failed to create agent group:', error);
            throw error;
        }
    },
    updateAgentGroup: async (groupId, data) => {
        try {
            const response = await api.put(`/api/agents/groups/${groupId}`, data);
            return response.data;
        } catch (error) {
            console.error('Failed to update agent group:', error);
            throw error;
        }
    },



    deleteAgentGroup: async (groupId) => {
        try {
            const response = await api.delete(`/api/agents/groups/${groupId}`);
            return response.data;
        } catch (error) {
            console.error('Failed to delete agent group:', error);
            throw error;
        }
    },

    assignAgentToGroup: async (agentId, groupId) => {
        try {
            const response = await api.post('/api/agents/groups/assign', { agent_id: agentId, group_id: groupId });
            return response.data;
        } catch (error) {
            console.error('Failed to assign agent to group:', error);
            throw error;
        }
    },

    removeAgentFromGroup: async (agentId, groupId) => {
        try {
            const response = await api.delete(`/api/agents/groups/assign/${agentId}/${groupId}`);
            return response.data;
        } catch (error) {
            console.error('Failed to remove agent from group:', error);
            throw error;
        }
    },


    // ============= Conversation History =============

    getHistory: async (projectId = null, agentId = null) => {
        try {
            let params = [];
            if (projectId !== null && projectId !== undefined) params.push(`project_id=${projectId}`);
            if (agentId !== null && agentId !== undefined) params.push(`agent_id=${agentId}`);

            const queryString = params.length > 0 ? `?${params.join('&')}` : '';
            const response = await api.get(`/api/conversations${queryString}`);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch chat history:', error);
            throw error;
        }
    },

    getConversationDetail: async (conversationId) => {
        try {
            const response = await api.get(`/api/conversations/${conversationId}`);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch conversation detail:', error);
            throw error;
        }
    },

    deleteConversation: async (conversationId) => {
        try {
            await api.delete(`/api/conversations/${conversationId}`);
            return true;
        } catch (error) {
            console.error('Failed to delete conversation:', error);
            throw error;
        }
    },

    // ============= AI Configuration =============

    getAIConfig: async () => {
        try {
            const response = await api.get('/api/config');
            return response.data;
        } catch (error) {
            console.error('Failed to fetch AI configuration:', error);
            throw error;
        }
    },

    saveAIConfig: async (config) => {
        try {
            const response = await api.post('/api/config', config);
            return response.data;
        } catch (error) {
            console.error('Failed to save AI configuration:', error);
            throw error;
        }
    },

    // ============= Lead Management =============

    createLead: async (data) => {
        try {
            const response = await api.post('/api/leads', data);
            return response.data;
        } catch (error) {
            console.error('Failed to create lead:', error);
            throw error;
        }
    },

    getLeads: async (agentId = null) => {
        try {
            const endpoint = agentId ? `/api/leads?agent_id=${agentId}` : '/api/leads';
            const response = await api.get(endpoint);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch leads:', error);
            throw error;
        }
    },

    // ============= API Key Management =============

    getProjectApiKeys: async (projectId) => {
        try {
            const response = await api.get(`/api/projects/${projectId}/api-keys`);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch API keys:', error);
            throw error;
        }
    },

    createProjectApiKey: async (projectId, name) => {
        try {
            const response = await api.post(`/api/projects/${projectId}/api-keys`, { name });
            return response.data;
        } catch (error) {
            console.error('Failed to create API key:', error);
            throw error;
        }
    },

    deleteProjectApiKey: async (projectId, keyId) => {
        try {
            const response = await api.delete(`/api/projects/${projectId}/api-keys/${keyId}`);
            return response.data;
        } catch (error) {
            console.error('Failed to delete API key:', error);
            throw error;
        }
    },

    getProjectApiLogs: async (projectId, limit = 20, offset = 0) => {
        try {
            const response = await api.get(`/api/projects/${projectId}/api-logs?limit=${limit}&offset=${offset}`);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch API logs:', error);
            throw error;
        }
    },


    // ============= Voice / TTS =============

    getVoices: async (provider = 'edge-tts') => {
        try {
            const response = await api.get(`/api/voice/voices?provider=${provider}`);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch voices:', error);
            throw error;
        }
    },

    getVoiceStreamUrl: (text, voiceId = 'en-US-AriaNeural', options = {}) => {
        const { provider = 'edge-tts', rate = 1.0, pitch = 1.0, volume = 1.0 } = options;
        const params = new URLSearchParams({
            text,
            voice_id: voiceId,
            provider,
            rate: rate.toString(),
            pitch: pitch.toString(),
            volume: volume.toString()
        });
        return `${API_BASE_URL}/api/voice/tts?${params.toString()}`;
    },

    // ============= Analytics & Visitor Tracking =============

    getVisitors: async (filters = {}) => {
        try {
            const params = new URLSearchParams(filters);
            const response = await api.get(`/api/analytics/visitors?${params.toString()}`);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch visitors:', error);
            throw error;
        }
    },

    getVisitorDetail: async (visitorId) => {
        try {
            const response = await api.get(`/api/analytics/visitors/${visitorId}`);
            return response.data;
        } catch (error) {
            console.error('Failed to fetch visitor details:', error);
            throw error;
        }
    },

    getAnalyticsStats: async () => {
        try {
            const response = await api.get('/api/analytics/stats');
            return response.data;
        } catch (error) {
            console.error('Failed to fetch analytics stats:', error);
            throw error;
        }
    },

    cleanupSessions: async () => {
        try {
            const response = await api.post('/api/analytics/sessions/cleanup');
            return response.data;
        } catch (error) {
            console.error('Session cleanup failed:', error);
            throw error;
        }
    },

    getLiveAgents: async () => {
        try {
            const response = await api.get('/api/analytics/live/agents');
            return response.data;
        } catch (error) {
            console.error('Failed to fetch live agents:', error);
            throw error;
        }
    },

    getLiveSummary: async () => {
        try {
            const response = await api.get('/api/analytics/live/summary');
            return response.data;
        } catch (error) {
            console.error('Failed to fetch live summary:', error);
            throw error;
        }
    },

    completeConversation: async (conversationId) => {
        try {
            const response = await api.patch(`/api/conversations/${conversationId}/complete`);
            return response.data;
        } catch (error) {
            console.error('Failed to complete conversation:', error);
            throw error;
        }
    }



};

export default apiService;
