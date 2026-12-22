import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from 'components/ui/Header';
import Sidebar from 'components/ui/Sidebar';
import Icon from 'components/AppIcon';
import apiService from 'services/apiService';

// Components
import SpeechRecognitionSettings from './components/SpeechRecognitionSettings';
import TextToSpeechSettings from './components/TextToSpeechSettings';
import AudioQualitySettings from './components/AudioQualitySettings';
import VoiceTestingArea from './components/VoiceTestingArea';
import AccessibilityOptions from './components/AccessibilityOptions';

const VoiceSettingsControls = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('text-to-speech'); // Default to TTS for this module
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [showSaveConfirmation, setShowSaveConfirmation] = useState(false);
  const [isMobileView, setIsMobileView] = useState(window.innerWidth < 768);
  const [currentAgentId, setCurrentAgentId] = useState(null);
  const [isLoadingAgent, setIsLoadingAgent] = useState(true);

  const defaultSettings = {
    speechRecognition: {
      language: 'en-US',
      sensitivity: 75,
      voiceCommands: true,
      continuousListening: false,
      noiseReduction: true
    },
    textToSpeech: {
      voice: 'en-US-AriaNeural', // Default Edge-TTS
      rate: 1.0,
      volume: 1.0,
      pitch: 1.0,
      autoSpeak: true
    },
    audioQuality: {
      microphoneSource: 'default',
      noiseCancellation: true,
      audioFormat: 'webm',
      sampleRate: '44100',
      echoCancellation: true
    },
    accessibility: {
      visualFeedback: true,
      transcriptDisplay: true,
      highContrast: false,
      largeControls: false
    }
  };

  // Settings state
  const [settings, setSettings] = useState(defaultSettings);

  const tabs = [
    { id: 'speech-recognition', label: 'Speech Recognition', icon: 'Mic' },
    { id: 'text-to-speech', label: 'Text-to-Speech', icon: 'Volume2' },
    { id: 'audio-quality', label: 'Audio Quality', icon: 'Settings' },
    { id: 'voice-testing', label: 'Voice Testing', icon: 'TestTube' },
    { id: 'accessibility', label: 'Accessibility', icon: 'Eye' }
  ];

  const languages = [
    { code: 'en-US', name: 'English (US)', flag: '🇺🇸' },
    { code: 'en-GB', name: 'English (UK)', flag: '🇬🇧' },
    { code: 'es-ES', name: 'Spanish (Spain)', flag: '🇪🇸' },
    { code: 'fr-FR', name: 'French (France)', flag: '🇫🇷' },
    { code: 'de-DE', name: 'German (Germany)', flag: '🇩🇪' },
    { code: 'it-IT', name: 'Italian (Italy)', flag: '🇮🇹' },
    { code: 'pt-BR', name: 'Portuguese (Brazil)', flag: '🇧🇷' },
    { code: 'ja-JP', name: 'Japanese (Japan)', flag: '🇯🇵' },
    { code: 'ko-KR', name: 'Korean (South Korea)', flag: '🇰🇷' },
    { code: 'zh-CN', name: 'Chinese (Simplified)', flag: '🇨🇳' }
  ];

  const [voices, setVoices] = useState([]);
  const [isLoadingVoices, setIsLoadingVoices] = useState(true);

  useEffect(() => {
    const loadVoicesAndAgent = async () => {
      try {
        setIsLoadingVoices(true);
        setIsLoadingAgent(true);

        // Load Voices
        const fetchedVoices = await apiService.getVoices();
        setVoices(fetchedVoices);

        // Load Agent Settings (Assuming we are configuring the primary/first agent for now)
        const agents = await apiService.getAgents();
        if (agents && agents.length > 0) {
          const agent = agents[0];
          setCurrentAgentId(agent.id);

          if (agent.voice_id) {
            setSettings(prev => ({
              ...prev,
              textToSpeech: {
                ...prev.textToSpeech,
                voice: agent.voice_id || 'en-US-AriaNeural',
                rate: agent.tts_rate ?? 1.0,
                pitch: agent.tts_pitch ?? 1.0,
                volume: agent.tts_volume ?? 1.0
              }
            }));
          }
        }
      } catch (error) {
        console.error("Failed to load voices or agent details:", error);
      } finally {
        setIsLoadingVoices(false);
        setIsLoadingAgent(false);
      }
    };
    loadVoicesAndAgent();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleSettingChange = (category, setting, value) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [setting]: value
      }
    }));
    setHasUnsavedChanges(true);
  };

  const handleSaveSettings = async () => {
    try {
      if (currentAgentId) {
        await apiService.updateAgent(currentAgentId, {
          voice_id: settings.textToSpeech.voice,
          tts_rate: settings.textToSpeech.rate,
          tts_pitch: settings.textToSpeech.pitch,
          tts_volume: settings.textToSpeech.volume
        });
      }

      setHasUnsavedChanges(false);
      setShowSaveConfirmation(true);
      setTimeout(() => setShowSaveConfirmation(false), 3000);
    } catch (error) {
      console.error("Failed to save settings:", error);
      alert("Failed to save voice settings. Please try again.");
    }
  };

  const handleResetSettings = () => {
    setSettings(defaultSettings);
    setHasUnsavedChanges(true); // Treat reset as an unsaved change
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'speech-recognition':
        return (
          <SpeechRecognitionSettings
            settings={settings.speechRecognition}
            languages={languages}
            audioLevel={audioLevel}
            isRecording={isRecording}
            onSettingChange={(setting, value) => handleSettingChange('speechRecognition', setting, value)}
            onStartRecording={() => setIsRecording(true)}
            onStopRecording={() => setIsRecording(false)}
          />
        );
      case 'text-to-speech':
        return (
          <TextToSpeechSettings
            settings={settings.textToSpeech}
            voices={voices}
            isLoadingVoices={isLoadingVoices}
            onSettingChange={(setting, value) => handleSettingChange('textToSpeech', setting, value)}
          />
        );
      case 'audio-quality':
        return (
          <AudioQualitySettings
            settings={settings.audioQuality}
            onSettingChange={(setting, value) => handleSettingChange('audioQuality', setting, value)}
          />
        );
      case 'voice-testing':
        return (
          <VoiceTestingArea
            speechSettings={settings.speechRecognition}
            ttsSettings={settings.textToSpeech}
            audioSettings={settings.audioQuality}
          />
        );
      case 'accessibility':
        return (
          <AccessibilityOptions
            settings={settings.accessibility}
            onSettingChange={(setting, value) => handleSettingChange('accessibility', setting, value)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <Sidebar />

      <main className="ml-0 md:ml-64 pt-16">
        <div className="p-4 sm:p-6 lg:p-8">
          {/* Page Header */}
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold text-text-primary mb-2">Voice Settings & Controls</h1>

                {/* Information Alert */}
                <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-3 shadow-sm">
                  <div className="mt-0.5">
                    <Icon name="Info" size={18} className="text-blue-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-blue-900">Custom Agent Voices</h4>
                    <p className="text-xs text-blue-700 mt-1 leading-relaxed">
                      You can now configure unique voices, speech speed, and pitch for <strong>each individual agent</strong>.
                      Go to the <strong>Agents</strong> section, edit an agent, and look for the <strong>Voice & Audio</strong> tab for better control.
                    </p>
                  </div>
                </div>

                <p className="text-text-secondary">Configure speech recognition, text-to-speech, and audio quality settings for optimal voice interaction experience.</p>
              </div>

              <div className="flex items-center space-x-3 mt-4 sm:mt-0">
                {hasUnsavedChanges && (
                  <span className="text-sm text-warning flex items-center space-x-1">
                    <Icon name="AlertCircle" size={16} />
                    <span>Unsaved changes</span>
                  </span>
                )}

                <button
                  onClick={handleResetSettings}
                  className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary border border-border hover:border-secondary-300 rounded-lg transition-all duration-200"
                >
                  Reset to Defaults
                </button>

                <button
                  onClick={handleSaveSettings}
                  disabled={!hasUnsavedChanges}
                  className={`px-6 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${hasUnsavedChanges
                    ? 'bg-primary text-white hover:bg-primary-700 shadow-elevation-2'
                    : 'bg-secondary-100 text-text-secondary cursor-not-allowed'
                    }`}
                >
                  Save Settings
                </button>
              </div>
            </div>

            {/* Save Confirmation */}
            {showSaveConfirmation && (
              <div className="mb-6 p-4 bg-success-50 border border-success-100 rounded-lg flex items-center space-x-3">
                <Icon name="CheckCircle" size={20} className="text-success" />
                <span className="text-success-700 font-medium">Settings saved successfully!</span>
              </div>
            )}
          </div>

          {/* Mobile Tab Navigation */}
          {isMobileView && (
            <div className="mb-6">
              <div className="flex overflow-x-auto pb-2 space-x-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 ${activeTab === tab.id
                      ? 'bg-primary text-white shadow-elevation-2'
                      : 'bg-secondary-50 text-text-secondary hover:text-text-primary hover:bg-secondary-100'
                      }`}
                  >
                    <Icon name={tab.icon} size={16} />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Desktop Layout */}
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Desktop Tab Navigation */}
            {!isMobileView && (
              <div className="lg:w-64 flex-shrink-0">
                <div className="bg-surface border border-border rounded-xl p-4 shadow-elevation-2">
                  <h3 className="text-lg font-semibold text-text-primary mb-4">Settings Categories</h3>
                  <nav className="space-y-2">
                    {tabs.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${activeTab === tab.id
                          ? 'bg-primary-50 text-primary border border-primary-100' : 'text-text-secondary hover:text-text-primary hover:bg-secondary-50'
                          }`}
                      >
                        <Icon name={tab.icon} size={20} />
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </nav>
                </div>
              </div>
            )}

            {/* Main Content */}
            <div className="flex-1">
              <div className="bg-surface border border-border rounded-xl shadow-elevation-2">
                {renderTabContent()}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default VoiceSettingsControls;