// src/services/geminiService.js
import axios from 'axios';

class GeminiService {
    constructor() {
        this.apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
    }

    async sendMessage(message, history = []) {
        try {
            // If we have a backend proxy, use it. Otherwise, use a placeholder.
            console.log('GeminiService: Sending message', message);

            // Basic implementation - this should ideally call the backend or Google's API directly
            // For now, let's make it a wrapper that can be extended
            return {
                text: "This is a placeholder response from Gemini AI.",
                success: true
            };
        } catch (error) {
            console.error('GeminiService Error:', error);
            throw error;
        }
    }

    async generateText(prompt) {
        return this.sendMessage(prompt);
    }
}

const geminiService = new GeminiService();
export const generateText = (prompt) => geminiService.generateText(prompt);
export default geminiService;
