// Enhanced Voice Service with Whisper and ElevenLabs Integration
import ragConfig from '../config/ragConfig.js';
import apiService from './apiService';

class EnhancedVoiceService {
  constructor() {
    this.recognition = null;
    this.synthesis = window.speechSynthesis;
    this.isListening = false;
    this.isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    this.whisperClient = null;
    this.elevenLabsClient = null;
    this.currentAudio = null;


    if (this.isSupported) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.recognition = new SpeechRecognition();
      this.setupRecognition();
    }

    this.initializationPromise = this.initializeServices();
  }

  async initializeServices() {
    try {
      // Initialize Whisper API if configured
      if (ragConfig.voice.stt.provider === 'whisper' && ragConfig.voice.stt.whisper.apiKey) {
        this.initializeWhisper();
      }

      // Initialize ElevenLabs if configured
      if (ragConfig.voice.tts.provider === 'elevenlabs' && ragConfig.voice.tts.elevenlabs.apiKey) {
        this.initializeElevenLabs();
      }
    } catch (error) {
      console.error('Voice service initialization failed:', error);
    }
  }

  initializeWhisper() {
    this.whisperClient = {
      apiKey: ragConfig.voice.stt.whisper.apiKey,
      model: ragConfig.voice.stt.whisper.model,
      baseUrl: 'https://api.openai.com/v1/audio/transcriptions'
    };
  }

  initializeElevenLabs() {
    if (ragConfig.voice.tts.elevenlabs?.apiKey) {
      this.elevenLabsClient = {
        apiKey: ragConfig.voice.tts.elevenlabs.apiKey,
        voiceId: ragConfig.voice.tts.elevenlabs.voiceId,
        model: ragConfig.voice.tts.elevenlabs.model,
        baseUrl: `https://api.elevenlabs.io/v1/text-to-speech/${ragConfig.voice.tts.elevenlabs.voiceId}`
      };
    } else {
      this.elevenLabsClient = null;
    }
  }

  setupRecognition() {
    if (!this.recognition) return;

    const config = ragConfig.voice.stt.webSpeech;
    this.recognition.continuous = config.continuous;
    this.recognition.interimResults = config.interimResults;
    this.recognition.lang = config.language;
    this.recognition.maxAlternatives = 1;
  }

  // Enhanced speech-to-text with Whisper fallback
  async transcribeAudio(audioBlob) {
    try {
      if (this.whisperClient) {
        return await this.transcribeWithWhisper(audioBlob);
      } else {
        return await this.transcribeWithWebSpeech(audioBlob);
      }
    } catch (error) {
      console.error('Audio transcription failed:', error);
      throw error;
    }
  }

  async transcribeWithWhisper(audioBlob) {
    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'audio.wav');
      formData.append('model', this.whisperClient.model);
      formData.append('language', 'en');

      const response = await fetch(this.whisperClient.baseUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.whisperClient.apiKey}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error(`Whisper API error: ${response.status}`);
      }

      const result = await response.json();
      return result.text;
    } catch (error) {
      console.error('Whisper transcription failed:', error);
      throw error;
    }
  }

  transcribeWithWebSpeech(audioBlob) {
    return new Promise((resolve, reject) => {
      if (!this.isSupported) {
        reject(new Error('Web Speech API not supported'));
        return;
      }

      // Web Speech API doesn't directly support audio blobs
      // This would need additional implementation for blob processing
      reject(new Error('Web Speech API blob transcription not implemented'));
    });
  }

  // Start listening with enhanced options
  startListening(onResult, onError, options = {}) {
    if (!this.isSupported) {
      onError('Speech recognition not supported');
      return;
    }

    if (this.isListening) {
      this.stopListening();
    }

    this.isListening = true;

    // Configure recognition based on options
    if (options.language) {
      this.recognition.lang = options.language;
    }

    this.recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      onResult(finalTranscript, interimTranscript);
    };

    this.recognition.onerror = (event) => {
      this.isListening = false;
      onError(event.error);
    };

    this.recognition.onend = () => {
      this.isListening = false;
    };

    try {
      this.recognition.start();
    } catch (error) {
      this.isListening = false;
      onError(error.message);
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
  }

  // Enhanced text-to-speech with ElevenLabs
  async speak(text, options = {}) {
    await this.initializationPromise;
    try {
      // Priority: 1. ElevenLabs (if configured) 2. Backend Stream (High quality) 3. Browser-native
      if (this.elevenLabsClient && ragConfig.voice.tts.provider === 'elevenlabs') {
        return await this.speakWithElevenLabs(text, options);
      } else {
        return await this.speakWithBackendStream(text, options);
      }
    } catch (error) {
      console.error('Advanced TTS failed, falling back to Web Speech:', error);
      return await this.speakWithWebSpeech(text, options);
    }
  }

  async speakWithBackendStream(text, options = {}) {
    this.stopSpeaking();

    return new Promise((resolve, reject) => {
      try {
        const voiceId = options.voice || 'en-US-AriaNeural';
        // Add cache buster to ensure voice changes are immediate
        const tSearch = new URLSearchParams(options);
        tSearch.append('t', Date.now());

        const url = apiService.getVoiceStreamUrl(text, voiceId, Object.fromEntries(tSearch));

        this.currentAudio = new Audio(url);

        this.currentAudio.onplay = () => console.log('Backend audio stream started');
        this.currentAudio.onended = () => {
          console.log('Backend audio stream ended');
          this.currentAudio = null;
          resolve();
        };
        this.currentAudio.onerror = (e) => {
          console.error('Audio stream error:', e);
          this.currentAudio = null;
          reject(e);
        };

        this.currentAudio.play().catch(reject);
      } catch (error) {
        this.currentAudio = null;
        reject(error);
      }
    });
  }


  async speakWithElevenLabs(text, options = {}) {
    return new Promise(async (resolve, reject) => {
      try {
        const voiceId = options.voiceId || this.elevenLabsClient.voiceId;
        const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'xi-api-key': this.elevenLabsClient.apiKey
          },
          body: JSON.stringify({
            text: text,
            model_id: options.model || this.elevenLabsClient.model,
            voice_settings: {
              stability: 0.5,
              similarity_boost: 0.75,
              style: 0.0,
              use_speaker_boost: true
            }
          })
        });

        if (!response.ok) {
          throw new Error(`ElevenLabs API error: ${response.status}`);
        }

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);

        audio.onplay = () => console.log('ElevenLabs audio playing');
        audio.onended = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        audio.onerror = (e) => {
          URL.revokeObjectURL(url);
          reject(e);
        };

        audio.play().catch(reject);
      } catch (error) {
        console.error('ElevenLabs speak failed:', error);
        reject(error);
      }
    });
  }

  speakWithWebSpeech(text, options = {}) {
    return new Promise((resolve, reject) => {
      if (!this.synthesis) {
        reject(new Error('Speech synthesis not supported'));
        return;
      }

      // Cancel any ongoing speech
      this.synthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);

      // Apply options
      const config = ragConfig.voice.tts.webSpeech;
      utterance.rate = options.rate || config.rate;
      utterance.pitch = options.pitch || config.pitch;
      utterance.volume = options.volume || config.volume;

      // Set voice if specified
      if (options.voice || config.voice) {
        const voices = this.synthesis.getVoices();
        // Priority: 1. Specified voice 2. Any "Natural" or "Google" English/Hindi voice
        const selectedVoice = voices.find(voice =>
          voice.name === (options.voice || config.voice)
        ) || voices.find(voice =>
          (voice.lang.includes('en') || voice.lang.includes('hi')) &&
          (voice.name.includes('Natural') || voice.name.includes('Google'))
        ) || voices[0];

        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }
      }

      utterance.onend = () => resolve();
      utterance.onerror = (error) => reject(error);

      this.synthesis.speak(utterance);
    });
  }

  // Stop current speech
  stopSpeaking() {
    if (this.synthesis) {
      this.synthesis.cancel();
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
  }


  // Get available voices
  getVoices() {
    if (!this.synthesis) return [];
    return this.synthesis.getVoices();
  }

  // Enhanced voice recording for RAG integration
  async startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000
        }
      });

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      const audioChunks = [];

      return new Promise((resolve, reject) => {
        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunks.push(event.data);
          }
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });

          try {
            const transcript = await this.transcribeAudio(audioBlob);
            resolve({
              audioBlob,
              transcript,
              duration: audioChunks.length
            });
          } catch (error) {
            reject(error);
          }
        };

        mediaRecorder.onerror = (error) => {
          reject(error);
        };

        mediaRecorder.start();

        // Return control object
        resolve({
          stop: () => {
            mediaRecorder.stop();
            stream.getTracks().forEach(track => track.stop());
          },
          mediaRecorder
        });
      });
    } catch (error) {
      console.error('Recording failed:', error);
      throw error;
    }
  }

  // Conversation Mode - Continuous speech interaction
  async startConversationMode() {
    if (!this.isSupported || !this.synthesis) {
      throw new Error('Conversation mode requires both speech recognition and synthesis support');
    }

    await this.speak('Hello! I\'m ready to chat. You can start speaking now.');

    // Set up continuous listening
    if (this.recognition) {
      this.recognition.continuous = true;
      try {
        this.recognition.start();
        this.isListening = true;
      } catch (e) {
        console.warn('Recognition already started');
      }
    }

    return {
      stop: () => {
        if (this.recognition) {
          this.recognition.continuous = false;
          this.stopListening();
        }
        this.stopSpeaking();
      }
    };
  }

  // Compatibility wrappers for testing
  async testTTS(text) {
    try {
      await this.speak(text || 'This is a voice test.');
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async testSTT() {
    return new Promise((resolve) => {
      if (!this.isSupported) {
        resolve({ success: false, error: 'STT not supported' });
        return;
      }

      const timeout = setTimeout(() => {
        this.stopListening();
        resolve({ success: false, error: 'Test timeout' });
      }, 5000);

      const originalOnResult = this.recognition.onresult;
      this.recognition.onresult = (event) => {
        clearTimeout(timeout);
        this.recognition.onresult = originalOnResult;
        const transcript = event.results[0][0].transcript;
        resolve({ success: true, transcript });
      };

      try {
        this.recognition.start();
      } catch (e) {
        clearTimeout(timeout);
        resolve({ success: false, error: 'Already listening' });
      }
    });
  }

  // Voice activity detection
  async detectVoiceActivity(audioStream) {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = audioContext.createAnalyser();
    const microphone = audioContext.createMediaStreamSource(audioStream);

    analyser.smoothingTimeConstant = 0.8;
    analyser.fftSize = 1024;
    microphone.connect(analyser);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    return {
      isActive: () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / bufferLength;
        return average > 20; // Threshold for voice detection
      },
      getLevel: () => {
        analyser.getByteFrequencyData(dataArray);
        return dataArray.reduce((a, b) => a + b) / bufferLength;
      },
      cleanup: () => {
        audioContext.close();
      }
    };
  }

  // Test voice capabilities
  async testVoiceCapabilities() {
    await this.initializationPromise;
    const capabilities = {
      speechRecognition: true, // Always true because we can use backend or browser
      speechSynthesis: true,  // Always true because we have backend streaming
      browserSpeechRecognition: this.isSupported,
      browserSpeechSynthesis: !!this.synthesis,
      whisperAPI: !!this.whisperClient,
      elevenLabsAPI: !!this.elevenLabsClient,
      mediaRecorder: !!window.MediaRecorder,
      getUserMedia: !!navigator.mediaDevices?.getUserMedia
    };

    // Test each capability
    if (capabilities.speechSynthesis) {
      try {
        await this.speakWithWebSpeech('Voice test', { volume: 0.1 });
        capabilities.speechSynthesisWorking = true;
      } catch (error) {
        capabilities.speechSynthesisWorking = false;
      }
    }

    if (capabilities.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
        capabilities.microphoneAccess = true;
      } catch (error) {
        capabilities.microphoneAccess = false;
      }
    }

    return capabilities;
  }
}

export default new EnhancedVoiceService();
