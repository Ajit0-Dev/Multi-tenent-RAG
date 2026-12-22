/**
 * VoiceService.js
 * Utility to manage Web Speech API for both Speech-to-Text (STT) and Text-to-Speech (TTS).
 */

class VoiceService {
    constructor() {
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
        this.isSpeaking = false;
        this.currentUtterance = null;

        if (this.isSupported) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = true;
            this.recognition.interimResults = true;
            this.recognition.lang = 'en-US';
        }
    }

    /**
     * Speech to Text (STT)
     */
    startListening(onResult, onError, onEnd, onStart) {
        if (!this.recognition) {
            onError('Speech recognition not supported in this browser.');
            return;
        }

        if (this.isActive) {
            console.warn('STT is already active.');
            return;
        }

        this.recognition.onresult = (event) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }
            onResult(transcript, event.results[event.results.length - 1].isFinal);
        };

        this.recognition.onerror = (event) => {
            this.isActive = false;
            // Handle common error codes
            let msg = event.error;
            if (event.error === 'not-allowed') msg = 'Microphone access denied. Please check site permissions.';
            if (event.error === 'no-speech') msg = 'No speech detected.';
            if (event.error === 'network') msg = 'Network error during speech recognition.';

            onError(msg);
        };

        this.recognition.onstart = () => {
            this.isActive = true;
            if (onStart) onStart();
        };

        this.recognition.onend = () => {
            this.isActive = false;
            if (onEnd) onEnd();
        };

        try {
            this.recognition.start();
        } catch (e) {
            this.isActive = false;
            onError(e.message || 'Failed to start voice recognition.');
        }
    }

    stopListening() {
        if (this.recognition && this.isActive) {
            this.recognition.stop();
            this.isActive = false;
        }
    }

    /**
     * Text to Speech (TTS)
     */
    speak(text, onEnd, onStart) {
        // Stop any current speech
        this.stopSpeaking();

        if (!text) return;

        this.currentUtterance = new SpeechSynthesisUtterance(text);

        // Try to find a good natural voice
        const voices = this.synthesis.getVoices();
        const preferredVoice = voices.find(v => v.name.includes('Google') || v.name.includes('Natural')) || voices[0];
        if (preferredVoice) this.currentUtterance.voice = preferredVoice;

        this.currentUtterance.onstart = () => {
            this.isSpeaking = true;
            if (onStart) onStart();
        };

        this.currentUtterance.onend = () => {
            this.isSpeaking = false;
            this.currentUtterance = null;
            if (onEnd) onEnd();
        };

        this.currentUtterance.onerror = (event) => {
            this.isSpeaking = false;
            this.currentUtterance = null;
            if (onEnd) onEnd();
        };

        this.synthesis.speak(this.currentUtterance);
    }

    stopSpeaking() {
        if (this.synthesis.speaking) {
            this.synthesis.cancel();
        }
        this.isSpeaking = false;
        this.currentUtterance = null;
    }
}

export const voiceService = new VoiceService();
