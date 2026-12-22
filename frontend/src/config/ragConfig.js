// Enhanced RAG Configuration for Local Backend
// Supports local FastAPI backend with Groq + FAISS

export const ragConfig = {
  // Backend Configuration
  backend: {
    url: 'http://localhost:8000',
    endpoints: {
      chat: '/chat',
      ingest: '/ingest',
      status: '/'
    }
  },

  // Document Processing Configuration
  documents: {
    // Supported file types
    supportedTypes: ['.pdf', '.txt', '.md', '.png', '.jpg', '.jpeg', '.webp', '.docx'],

    // File size limits (in bytes)
    maxFileSize: {
      pdf: 50 * 1024 * 1024, // 50MB
      image: 10 * 1024 * 1024, // 10MB
      text: 5 * 1024 * 1024, // 5MB
      docx: 25 * 1024 * 1024 // 25MB
    }
  },

  // Session Management
  session: {
    // Enable session tracking
    enabled: true,

    // Session timeout (ms)
    timeout: 30 * 60 * 1000, // 30 minutes
    // Mandatory user info collection
    requiredFields: ['name', 'email', 'purpose'],

    // Email Notifications
    emailNotifications: {
      enabled: false,
      provider: 'resend',
      apiKey: '',
      fromEmail: 'onboarding@resend.dev',
      templates: {
        welcome: { subject: 'Welcome', html: '<p>Welcome!</p>' },
        sessionSummary: { subject: 'Session Summary', html: '<p>Summary</p>' }
      }
    },

    // Field configuration for user info form
    fieldConfig: {
      name: {
        label: 'Full Name',
        type: 'text',
        placeholder: 'Enter your full name'
      },
      email: {
        label: 'Email Address',
        type: 'email',
        placeholder: 'Enter your email address'
      },
      purpose: {
        label: 'Purpose of Chat',
        type: 'text',
        placeholder: 'What brings you here today?'
      }
    },

    // Session summary generation
    summaryEnabled: true,
  },

  // Moderation & Feedback
  moderation: {
    // Enable feedback collection
    enabled: true,
    // Database logging
    logIncorrectAnswers: true,
  },

  // Voice Configuration
  voice: {
    // Speech-to-Text
    stt: {
      provider: 'web-speech',
      webSpeech: {
        language: 'en-US',
        continuous: false,
        interimResults: true
      },
      whisper: {
        apiKey: '',
        model: 'whisper-1',
        baseUrl: 'https://api.openai.com/v1/audio/transcriptions'
      }
    },

    // Text-to-Speech
    tts: {
      provider: 'edge-tts',
      webSpeech: {
        rate: 1,
        pitch: 1,
        volume: 0.8,
        voice: null // Will be set dynamically
      },
      elevenlabs: {
        apiKey: import.meta.env.VITE_ELEVENLABS_API_KEY || '',
        voiceId: '21m00Tcm4labaLnx8030', // Default: Rachel
        model: 'eleven_multilingual_v2'
      }
    }
  },

  // Development/Debug Configuration
  debug: {
    enabled: import.meta.env.MODE === 'development',
    logLevel: 'info'
  }
};

export default ragConfig;
