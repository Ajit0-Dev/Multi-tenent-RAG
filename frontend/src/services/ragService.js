// src/services/ragService.js
import apiService from './apiService.js';
import ragConfig from '../config/ragConfig.js';

class RAGService {
    constructor() {
        this.sessions = new Map();
        this.initialized = false;
    }

    async initialize() {
        console.log('RAG Service initializing...');
        this.initialized = true;
        return true;
    }

    async chatWithRAG(message, sessionId, options = {}) {
        try {
            // Add Contextual Awareness (URL) to message if available
            const enrichedMessage = options.currentUrl
                ? `[User is currently viewing: ${options.currentUrl}]\n${message}`
                : message;

            const response = await apiService.chat(
                options.projectId || 0,
                enrichedMessage,
                [], // history handled by backend/caller
                options.conversationId,
                options.agentId,
                options.force_new_conversation,
                options.fingerprint,
                options.groupId
            );


            // Dynamic Intent Detection logic
            let intent = 'general';
            let action = null;
            const lowerMessage = message.toLowerCase();

            // Get keywords from options (provided by Agent model)
            const keywordString = options.intent_keywords || 'access,project,join';
            const keywords = keywordString.split(',').map(k => k.trim().toLowerCase());

            if (keywords.some(k => lowerMessage.includes(k))) {
                intent = 'access_request';
                action = 'SHOW_FORM';
            }

            return {
                response: response.response,
                ragUsed: response.context_used && response.context_used.length > 0,
                relevantDocuments: response.context_used || [],
                conversation_id: response.conversation_id,
                visitor_id: response.visitor_id,
                suggestions: response.suggestions || ['Tell me more', 'Explain in detail'],
                intent: intent,
                action: action
            };

        } catch (error) {
            console.error('RAG Chat Error:', error);
            throw error;
        }
    }

    async processDocument(file, sessionId) {
        try {
            // Assuming projectId 0 or from sessionId
            const response = await apiService.uploadFile(file, 0);
            return {
                success: true,
                documentId: response.id,
                name: file.name
            };
        } catch (error) {
            console.error('Document Processing Error:', error);
            throw error;
        }
    }

    getSessionDocuments(sessionId) {
        return []; // Mocked for now, should fetch from backend if needed
    }

    async deleteDocument(documentId, sessionId) {
        return apiService.deleteDocument(0, documentId);
    }

    async generateSessionSummary(sessionId) {
        return {
            summary: "Session summary goes here."
        };
    }
}

export default new RAGService();
