// Advanced AI service for the floating chatbot
import apiService from './apiService.js';

class FloatingChatbotAI {
  constructor() {
    this.context = [];
  }

  // Process message using Python Backend
  async processMessage(message, settings = {}) {
    try {
      // Add Contextual Awareness (URL) to message if available
      const enrichedMessage = settings.currentUrl
        ? `[User is currently viewing: ${settings.currentUrl}]\n${message}`
        : message;

      // Add to local context
      if (settings.force_new_conversation) {
        this.context = [];
      }
      this.context.push({ role: 'user', content: enrichedMessage, timestamp: new Date() });

      // Call Backend
      const response = await apiService.chat(
        settings.projectId || 0,
        message,
        this.context,
        settings.conversationId,
        settings.agentId,
        settings.force_new_conversation
      );

      const aiText = response.response;

      // Add response to context
      this.context.push({
        role: 'assistant',
        content: aiText,
        timestamp: new Date()
      });

      // Keep context manageable (last 20 exchanges)
      if (this.context.length > 40) {
        this.context = this.context.slice(-40);
      }

      // Dynamic Intent Detection logic
      let intent = 'general';
      let action = null;
      const lowerMessage = message.toLowerCase();

      // Get keywords from settings (provided by Agent model)
      const keywordString = settings.intent_keywords || 'access,project,join';
      const keywords = keywordString.split(',').map(k => k.trim().toLowerCase());

      if (keywords.some(k => lowerMessage.includes(k)) || response.intent === 'lead_form' || response.action === 'SHOW_FORM') {
        intent = 'access_request';
        action = 'SHOW_FORM';
      }

      return {
        content: aiText,
        intent: intent,
        action: action,
        entities: {},
        confidence: 0.99,
        suggestions: ['Ask another question relative to your document'],
        conversationId: response.conversation_id
      };
    } catch (error) {
      console.error('AI Processing Error:', error);

      return {
        content: "I'm having trouble connecting to the backend. Please make sure the Python server is running (port 8000).",
        intent: 'error',
        entities: {},
        confidence: 0.0,
        suggestions: ['Refresh page', 'Check backend']
      };
    }
  }

  clearContext() {
    this.context = [];
  }
}


export default new FloatingChatbotAI();
