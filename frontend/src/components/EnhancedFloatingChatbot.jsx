import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from './AppIcon';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import floatingChatbotAI from '../services/floatingChatbotAI';
import ragService from '../services/ragService';
import sessionService from '../services/sessionService';
import ChatbotSettings from './ChatbotSettings';
import enhancedVoiceService from '../services/enhancedVoiceService';
import FileUpload from './FileUpload';
import UserInfoModal from './UserInfoModal';
import ModerationPanel from './ModerationPanel';
import AnalyticsDashboard from './AnalyticsDashboard';
import AIInsights from './AIInsights';
import EnhancedVoicePanel from './EnhancedVoicePanel';
import LeadFormModal from './LeadFormModal';
import { useToast } from './Toast';
import analyticsService from '../services/analyticsService';
import { apiService } from '../services/apiService';

// Helper Component: Header Action Button
const HeaderAction = ({ icon, label, onClick, active }) => (
  <motion.button
    whileHover={{ scale: 1.1, y: -2 }}
    whileTap={{ scale: 0.95 }}
    onClick={onClick}
    className={`flex flex-col items-center space-y-1 p-1.5 rounded-xl transition-all ${active ? 'bg-white/20 text-white' : 'text-white/70 hover:text-white hover:bg-white/10'
      }`}
    title={label}
  >
    <Icon name={icon} size={16} />
    <span className="text-[9px] font-bold uppercase tracking-wider">{label}</span>
  </motion.button>
);

// Helper Component: Message Bubble
const MessageBubble = ({ message, isLast, selectedAgent, onSpeak, isSpeakingGlobal }) => {
  const isUser = message.type === 'user';
  const isSystem = message.type === 'system';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9, filter: 'blur(10px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} w-full mb-6`}
    >
      <div className={`flex max-w-[90%] ${isUser ? 'flex-row-reverse' : 'flex-row'} items-end gap-3`}>
        {!isUser && !isSystem && (
          <div className="flex-shrink-0 mb-1">
            {selectedAgent?.image_url ? (
              <motion.img
                src={selectedAgent.image_url}
                alt={selectedAgent.name}
                className="w-10 h-10 rounded-xl object-cover shadow-lg border-2 border-white"
                whileHover={{ scale: 1.1 }}
              />
            ) : (
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-md relative group" style={{ backgroundColor: selectedAgent?.color_scheme || '#2563eb' }}>
                <Icon name="Bot" size={22} color="white" className="relative z-10" />
              </div>
            )}
          </div>
        )}
        <div className={`relative px-5 py-4 rounded-3xl transition-all duration-300 ${isUser
          ? 'bg-blue-600 text-white shadow-xl shadow-blue-500/20 rounded-br-none border border-blue-500/10'
          : isSystem
            ? 'bg-slate-100 text-slate-500 text-[11px] font-bold text-center w-full !max-w-full rounded-xl uppercase tracking-widest py-2 px-4'
            : 'bg-white text-slate-800 shadow-xl border border-slate-100 rounded-bl-none backdrop-blur-sm bg-white/95'
          }`}
          style={(!isUser && !isSystem) ? { borderLeft: `6px solid ${selectedAgent?.color_scheme || 'transparent'}` } : {}}
        >
          {!isSystem && (
            <div className="text-[15px] leading-relaxed">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                  code: ({ children, inline }) => (
                    inline
                      ? <code className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-mono text-xs">{children}</code>
                      : <div className="my-3 overflow-hidden rounded-xl border border-slate-200 shadow-sm">
                        <pre className="bg-slate-50 p-4 font-mono text-xs overflow-x-auto whitespace-pre-wrap text-slate-700">
                          {children}
                        </pre>
                      </div>
                  ),
                  ul: ({ children }) => <ul className="list-disc list-inside mb-3 space-y-1.5 marker:text-blue-500">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-inside mb-3 space-y-1.5 marker:text-blue-500">{children}</ol>,
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
          {isSystem && <span>{message.content}</span>}

          <div className={`mt-2 flex items-center gap-3 text-[10px] ${isUser ? 'text-blue-50/80' : 'text-slate-400 font-medium'}`}>
            <span className="flex items-center gap-1">
              <Icon name="Clock" size={10} />
              {new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit' }).format(message.timestamp)}
            </span>
            {message.ragUsed && (
              <span className="flex items-center gap-1 bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">
                <Icon name="ShieldCheck" size={10} />
                <span className="uppercase tracking-tighter font-bold text-[9px]">Official Context</span>
              </span>
            )}

            {!isUser && !isSystem && (
              <motion.button
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => onSpeak(message.content, selectedAgent)}

                className="ml-auto p-1.5 hover:bg-slate-100 rounded-lg transition-colors group/speaker"
                title="Listen to this message"
              >
                <Icon
                  name="Volume2"
                  size={14}
                  className={isSpeakingGlobal ? "text-blue-500 animate-pulse" : "text-slate-400 group-hover/speaker:text-blue-500"}
                />
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// Helper Component: Typing Indicator
const TypingIndicator = () => (
  <motion.div
    initial={{ opacity: 0, x: -10 }}
    animate={{ opacity: 1, x: 0 }}
    className="flex items-center space-x-2 mb-4"
  >
    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
      <Icon name="Cpu" size={14} className="animate-pulse" />
    </div>
    <div className="px-4 py-3 bg-slate-100 rounded-2xl rounded-tl-sm flex space-x-1">
      <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
      <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
      <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
    </div>
  </motion.div>
);

const EnhancedFloatingChatbot = () => {
  const { showToast, ToastContainer } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [showUserInfoModal, setShowUserInfoModal] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [uploadedDocuments, setUploadedDocuments] = useState([]);
  const [showFileUpload, setShowFileUpload] = useState(false);
  const [ragEnabled, setRagEnabled] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);
  const [hasNewMessage, setHasNewMessage] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showProactiveBubble, setShowProactiveBubble] = useState(false);
  const [hasShownProactive, setHasShownProactive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [settings, setSettings] = useState({
    autoOpen: false,
    soundNotifications: true,
    showTyping: true,
    responseStyle: 'friendly',
    responseLength: 'balanced',
    smartSuggestions: true,
    contextMemory: true,
    theme: 'auto',
    position: 'bottom-right',
    animations: true,
    saveHistory: true,
    analytics: false,
    voiceEnabled: true,
    autoSpeak: false
  });
  const [voiceModeActive, setVoiceModeActive] = useState(false);
  const [speechSupport, setSpeechSupport] = useState({ speechToText: false, textToSpeech: false });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showEnhancedVoicePanel, setShowEnhancedVoicePanel] = useState(false);
  const [conversationStartTime, setConversationStartTime] = useState(null);
  const [messageCount, setMessageCount] = useState(0);
  const [currentUrl, setCurrentUrl] = useState(window.location.pathname);
  const [voiceUsageCount, setVoiceUsageCount] = useState(0);
  const [documentsUsedInSession, setDocumentsUsedInSession] = useState(false);
  const [proactiveTimer, setProactiveTimer] = useState(null);
  const [viewMode, setViewMode] = useState('chat'); // 'chat' or 'history'
  const [historyConversations, setHistoryConversations] = useState([]);
  const [isFetchingHistory, setIsFetchingHistory] = useState(false);
  const [forceNewNext, setForceNewNext] = useState(false);
  const [visitorId, setVisitorId] = useState(null);
  const [fingerprint, setFingerprint] = useState(null);
  const [groupId, setGroupId] = useState(null);
  const [groupData, setGroupData] = useState(null);




  // Onboarding Engine State
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [onboardingAnswers, setOnboardingAnswers] = useState({});
  const [onboardingQuestions, setOnboardingQuestions] = useState([]);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadFormAgent, setLeadFormAgent] = useState(null);
  const [escalationOffered, setEscalationOffered] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  // Onboarding Engine Initialization
  const initializeOnboarding = (agent) => {
    if (agent && agent.questions && agent.questions.length > 0) {
      const mandatoryQuestions = agent.questions
        .filter(q => q.is_mandatory)
        .sort((a, b) => a.sort_order - b.sort_order);

      if (mandatoryQuestions.length > 0) {
        setOnboardingQuestions(mandatoryQuestions);
        setIsOnboarding(true);
        setOnboardingStep(0);
        setOnboardingAnswers({}); // Clear previous answers

        const firstQuestion = mandatoryQuestions[0];
        setMessages([{
          id: Date.now(),
          type: 'ai',
          content: `${agent.greeting_message || `Hello! I'm ${agent.name}, your virtual assistant.`}\n\nTo help you better, I have a few quick questions.\n\n${firstQuestion.question_text}`,
          timestamp: new Date()
        }]);
      } else {
        // No mandatory questions — show dynamic greeting
        setIsOnboarding(false);
        setMessages([{
          id: Date.now(),
          type: 'ai',
          content: agent.greeting_message || `Hello! 👋 I'm **${agent.name}**, your virtual assistant. How can I help you today?`,
          timestamp: new Date()
        }]);
      }
    } else if (agent) {
      setIsOnboarding(false);
      setMessages([{
        id: Date.now(),
        type: 'ai',
        content: agent.greeting_message || `Hello! 👋 How can I help you today?`,
        timestamp: new Date()
      }]);
    }
  };

  // Track URL changes for Contextual Awareness
  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentUrl(window.location.pathname);
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  // Initialize Visitor Tracking & Group Configuration
  useEffect(() => {
    const initVisitor = async () => {
      // 1. Read config from URL params or window config
      const urlParams = new URLSearchParams(window.location.search);
      const configGroupId = urlParams.get('groupId') || window.CHATBOT_CONFIG?.groupId || null;
      const configApiKey = urlParams.get('apiKey') || window.CHATBOT_CONFIG?.apiKey || null;
      const configSessionId = urlParams.get('sessionId') || window.CHATBOT_CONFIG?.sessionId || null;

      setGroupId(configGroupId);
      if (configSessionId && !sessionId) setSessionId(configSessionId);

      // 2. Fetch Group Details if ID exists
      if (configGroupId) {
        try {
          const details = await apiService.getAgentGroup(configGroupId);
          setGroupData(details);
        } catch (e) {
          console.warn("Failed to fetch group details:", e);
        }
      }

      // 3. Fingerprinting
      let fp = localStorage.getItem('visitor_fingerprint');
      if (!fp) {
        fp = 'v_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        localStorage.setItem('visitor_fingerprint', fp);
      }
      setFingerprint(fp);

      // Log Page Visit (Hit)
      try {
        await apiService.chat(0, "VISITOR_HIT", [], null, null, false, fp, configGroupId);
      } catch (e) {
        console.warn("Analytics hit failed, continuing anyway.");
      }
    };
    initVisitor();
  }, []);



  // Initialize services and session
  useEffect(() => {
    const initializeServices = async () => {
      try {
        // ... previous initialization code (RAG, Session, Speech) ...
        await ragService.initialize();
        setRagEnabled(true);
        await sessionService.initialize();
        const support = await enhancedVoiceService.testVoiceCapabilities();
        setSpeechSupport({
          speechToText: support.speechRecognition,
          textToSpeech: true, // Always true because of backend streaming
          fullSupport: support.speechRecognition && support.speechSynthesis
        });

        enhancedVoiceService.startListening((final, interim) => {
          if (final) {
            setInputMessage(final);
            setIsListening(false);
            handleSendMessage(final);
          }
        }, (err) => {
          setVoiceError(err);
          setIsListening(false);
          showToast(`Voice error: ${err}`, 'error');
        });

        const newSessionId = sessionService.createSession();
        setSessionId(newSessionId);

        const agentsData = await apiService.getAgents();
        setAgents(agentsData);

        let initialAgent = null;
        if (agentsData.length > 0) {
          const savedAgentId = localStorage.getItem('chatbot_agent_id');
          initialAgent = savedAgentId
            ? agentsData.find(a => a.id === parseInt(savedAgentId)) || agentsData[0]
            : agentsData[0];

          setSelectedAgent(initialAgent);

          // Use the new reusable onboarding initializer
          initializeOnboarding(initialAgent);
        }

        if (!initialAgent) {
          const greeting = groupData?.greeting_message || 'Hello! 👋 How can I help you today?';
          setMessages([{ id: Date.now(), type: 'ai', content: greeting, timestamp: new Date() }]);
        }


        // --- PROACTIVE ENGAGEMENT LOGIC ---
        // Show a little "peek-a-boo" bubble after 10 seconds if chat isn't open
        const timer = setTimeout(() => {
          if (!isOpen && !hasShownProactive) {
            setShowProactiveBubble(true);
            setHasShownProactive(true);
          }
        }, 10000); // 10 second delay

        return () => clearTimeout(timer);
      } catch (error) {
        console.error('Service initialization failed:', error);
        // Continue with basic functionality
        const newSessionId = 'session_' + Date.now();
        setSessionId(newSessionId);
      }
    };

    if (isOpen && !sessionId) {
      initializeServices();
    }
  }, [isOpen, sessionId]);

  // Proactive Greeting Logic
  useEffect(() => {
    if (!hasShownProactive && selectedAgent?.proactive_trigger_seconds > 0) {
      const timer = setTimeout(() => {
        if (messages.length === 1 && !isTyping) {
          const proactiveMsg = {
            id: Date.now(),
            type: 'ai',
            content: selectedAgent.greeting_message || `Hi! I'm ${selectedAgent.name}. Person A is currently busy, but I can help you explore our projects or answer questions while you wait.`,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, proactiveMsg]);
          setHasShownProactive(true);
          setIsOpen(true);

          // Play notification sound if enabled
          if (settings.soundNotifications) {
            const audio = new Audio('/notification.mp3');
            audio.play().catch(e => console.log('Audio play blocked'));
          }
        }
      }, selectedAgent.proactive_trigger_seconds * 1000);

      setProactiveTimer(timer);
      return () => clearTimeout(timer);
    }
  }, [hasShownProactive, selectedAgent, messages.length, isTyping, settings.soundNotifications]);

  useEffect(() => {
    const loadLastConversation = async () => {
      try {
        const history = await apiService.getHistory(settings.projectId || 0);
        if (history && history.length > 0) {
          const lastConv = history[0];
          setConversationId(lastConv.id);

          const detail = await apiService.getConversationDetail(lastConv.id);
          if (detail && detail.messages && detail.messages.length > 0) {
            const adaptedMessages = detail.messages.map(m => ({
              id: m.id,
              type: m.role === 'user' ? 'user' : 'ai',
              content: m.content,
              timestamp: new Date(m.created_at),
              ragUsed: !!m.citations,
              relevantDocuments: m.citations ? JSON.parse(m.citations) : []
            }));
            setMessages(adaptedMessages);
          }
        }
      } catch (error) {
        console.error('Failed to load last conversation:', error);
      }
    };

    if (isOpen && sessionId && !conversationId) {
      loadLastConversation();
    }
  }, [isOpen, sessionId, conversationId, settings.projectId]);

  // Load uploaded documents for session
  useEffect(() => {
    if (sessionId && ragEnabled) {
      const documents = ragService.getSessionDocuments(sessionId);
      setUploadedDocuments(documents);
    }
  }, [sessionId, ragEnabled]);

  // Quick action buttons with enhanced options
  const quickActions = [
    { icon: 'HelpCircle', text: 'How can I help?', action: 'help', gradient: 'from-blue-500 to-cyan-500' },
    { icon: 'FileText', text: 'Document Q&A', action: 'document', gradient: 'from-green-500 to-teal-500' },
    { icon: 'Brain', text: 'AI Analysis', action: 'analysis', gradient: 'from-purple-500 to-pink-500' },
    { icon: 'Lightbulb', text: 'Get Ideas', action: 'ideas', gradient: 'from-orange-500 to-red-500' }
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }

    // Initialize frequent questions as suggestions
    if (isOpen && messages.length === 1) {
      setSuggestions([
        "Real IT Solutions kya hai?",
        "Aap meri kaise madad kr sakte hain?",
        "Company ki services kya hain?"
      ]);
    }
  }, [isOpen]);

  const fetchHistoryList = async () => {
    setIsFetchingHistory(true);
    try {
      const history = await apiService.getHistory(settings.projectId || 0);
      setHistoryConversations(history || []);
    } catch (error) {
      console.error('Failed to fetch history list:', error);
      showToast('Failed to load history', 'error');
    } finally {
      setIsFetchingHistory(false);
    }
  };

  const handleStartNewChat = () => {
    if (messages.length <= 1) {
      showToast('You already have a fresh chat!', 'info');
      return;
    }

    if (confirm('Start a new conversation? Your current progress will be saved in history.')) {
      setMessages([{
        id: Date.now(),
        type: 'ai',
        content: selectedAgent?.greeting_message || `Hello! 👋 I'm **${selectedAgent?.name || 'Assistant'}**, how can I help you today?`,
        timestamp: new Date()
      }]);
      setConversationId(null);
      setForceNewNext(true);
      floatingChatbotAI.clearContext();
      setViewMode('chat');
      showToast('New conversation started', 'success');

    }
  };

  const handleLoadConversation = async (convId) => {
    setIsLoading(true);
    try {
      const detail = await apiService.getConversationDetail(convId);
      if (detail && detail.messages) {
        const adaptedMessages = detail.messages.map(m => ({
          id: m.id,
          type: m.role === 'user' ? 'user' : 'ai',
          content: m.content,
          timestamp: new Date(m.created_at),
          ragUsed: !!m.citations,
          relevantDocuments: m.citations ? JSON.parse(m.citations) : []
        }));
        setMessages(adaptedMessages);
        setConversationId(convId);
        setViewMode('chat');
        setForceNewNext(false);
        showToast('Conversation loaded', 'success');
      }
    } catch (error) {
      console.error('Failed to load conversation:', error);
      showToast('Failed to load conversation', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault();
        toggleChatbot();
      }
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
      // Voice shortcuts (only when chatbot is open)
      if (isOpen) {
        if ((event.ctrlKey || event.metaKey) && event.key === 'm') {
          event.preventDefault();
          handleVoiceToggle();
        }
        if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'V') {
          event.preventDefault();
          if (voiceModeActive) {
            stopConversationMode();
          } else {
            startConversationMode();
          }
        }
        if ((event.ctrlKey || event.metaKey) && event.key === 't') {
          event.preventDefault();
          testVoiceFeatures();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, voiceModeActive]);
  // Enhanced AI response with RAG capabilities
  const getAIResponse = async (userMessage, currentUrlContext = null) => {
    try {
      if (ragEnabled && sessionId) {
        // Use RAG service for enhanced responses
        const ragResponse = await ragService.chatWithRAG(userMessage, sessionId, {
          useRAG: uploadedDocuments.length > 0,
          includeHistory: settings.contextMemory,
          conversationId: forceNewNext ? null : conversationId,
          force_new_conversation: forceNewNext,
          agentId: selectedAgent?.id,
          groupId: groupId,
          intent_keywords: selectedAgent?.intent_keywords,
          business_goal: selectedAgent?.business_goal,
          currentUrl: currentUrlContext || window.location.pathname,
          fingerprint: fingerprint

        });


        if (forceNewNext) setForceNewNext(false);


        // Record interaction in session
        sessionService.recordInteraction(sessionId, {
          type: 'chat',
          userMessage,
          aiResponse: ragResponse.response,
          ragUsed: ragResponse.ragUsed,
          documentsReferenced: ragResponse.relevantDocuments
        });

        setSuggestions(ragResponse.suggestions || []);
        return {
          content: ragResponse.response,
          ragUsed: ragResponse.ragUsed,
          relevantDocuments: ragResponse.relevantDocuments,
          conversation_id: ragResponse.conversation_id,
          visitor_id: ragResponse.visitor_id,
          action: ragResponse.action,
          intent: ragResponse.intent
        };

      } else {
        // Fallback to basic AI service
        const aiResponse = await floatingChatbotAI.processMessage(userMessage, {
          ...settings,
          conversationId,
          agentId: selectedAgent?.id,
          intent_keywords: selectedAgent?.intent_keywords,
          business_goal: selectedAgent?.business_goal,
          currentUrl: currentUrlContext || window.location.pathname
        });
        setSuggestions(aiResponse.suggestions || []);
        return {
          content: aiResponse.content,
          conversation_id: aiResponse.conversationId,
          action: aiResponse.action,
          intent: aiResponse.intent
        };
      }
    } catch (error) {
      console.error('AI Response Error:', error);
      return {
        content: `I apologize, but I'm having trouble connecting to the AI brain. 🧠\n\n**Error details:** ${error.message || 'Unknown network error'}. Please ensure the backend server is running.`
      };
    }
  };

  // File upload handler
  const handleFileUpload = async (file, sessionId) => {
    try {
      setIsLoading(true);
      showToast('Processing document...', 'info');

      const result = await ragService.processDocument(file, sessionId);

      if (result.success) {
        // Update uploaded documents list
        const updatedDocuments = ragService.getSessionDocuments(sessionId);
        setUploadedDocuments(updatedDocuments);
        showToast(`Document "${file.name}" processed successfully!`, 'success');

        // Track document upload analytics
        setDocumentsUsedInSession(true);
        analyticsService.trackEngagement('document_uploaded', 1);

        // Add system message about document upload
        const systemMessage = {
          id: Date.now(),
          type: 'system',
          content: `📄 Document "${file.name}" has been uploaded and processed. You can now ask questions about its content!`,
          timestamp: new Date(),
          documentInfo: result
        };

        setMessages(prev => [...prev, systemMessage]);
      }
    } catch (error) {
      console.error('File upload failed:', error);
      showToast(`Failed to process "${file.name}": ${error.message}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // File removal handler
  const handleFileRemove = async (documentId) => {
    try {
      await ragService.deleteDocument(documentId, sessionId);
      const updatedDocuments = ragService.getSessionDocuments(sessionId);
      setUploadedDocuments(updatedDocuments);
      showToast('Document removed successfully', 'success');
    } catch (error) {
      console.error('File removal failed:', error);
      showToast('Failed to remove document', 'error');
    }
  };

  // User info submission handler
  const handleUserInfoSubmit = (userInfoData) => {
    setUserInfo(userInfoData);
    setShowUserInfoModal(false);
    showToast(`Welcome ${userInfoData.name}! Your session is now personalized.`, 'success');

    // Add welcome message
    const welcomeMessage = {
      id: Date.now(),
      type: 'ai',
      content: `Welcome ${userInfoData.name}! 👋 I'm excited to help you with "${userInfoData.purpose}". Let's get started!`,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, welcomeMessage]);
  };

  // Feedback submission handler
  const handleFeedbackSubmit = async (feedbackData) => {
    try {
      console.log('Feedback submitted:', feedbackData);
      showToast('Thank you for your feedback!', 'success');

      // Could integrate with analytics or logging service here
    } catch (error) {
      console.error('Feedback submission failed:', error);
    }
  };
  // Voice input handlers (Updated to use Web Speech Service)
  const startVoiceInput = () => {
    handleVoiceToggle();
  };

  const stopVoiceInput = () => {
    handleVoiceToggle();
  };

  const handleOnboardingComplete = async (finalAnswers) => {
    setIsLoading(true);
    try {
      // Prepare user data for the lead
      const userData = {
        ...finalAnswers,
        agent_name: selectedAgent?.name,
        timestamp: new Date().toISOString(),
        platform: "Floating Chatbot"
      };

      // Create lead in backend
      await apiService.createLead({
        agent_id: selectedAgent?.id,
        conversation_id: conversationId,
        user_data: userData
      });

      showToast("Thank you! Your requirements have been submitted.", "success");

      // Transition to regular chat
      const successMessage = {
        id: Date.now() + 1,
        type: 'ai',
        content: `Bohat shukriya! ✨ Maine aapki details note kar li hain. \n\nAb aap mujhse ${selectedAgent?.name || 'hamare projects'} ke baare mein kuch bhi puch sakte hain. Main aapki kaise madad karun?`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, successMessage]);
      setIsOnboarding(false);
    } catch (error) {
      console.error("Failed to submit onboarding data:", error);
      showToast("Something went wrong, but you can still chat with me.", "warning");
      setIsOnboarding(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper for typewriter effect (Streaming Simulation)
  const streamAIResponse = async (fullContent, otherFields) => {
    setIsTyping(false);
    const messageId = Date.now() + 5; // Unique ID

    const initialMsg = {
      id: messageId,
      type: 'ai',
      content: '',
      timestamp: new Date(),
      ...otherFields
    };

    setMessages(prev => [...prev, initialMsg]);

    const words = fullContent.split(/(\s+)/); // Keep spaces for more natural flow
    let currentContent = '';

    for (let i = 0; i < words.length; i++) {
      currentContent += words[i];

      // We use a functional update to ensure we have the latest messages
      setMessages(prev => {
        const newMsgs = [...prev];
        const msgIndex = newMsgs.findIndex(m => m.id === messageId);
        if (msgIndex !== -1) {
          newMsgs[msgIndex] = { ...newMsgs[msgIndex], content: currentContent };
        }
        return newMsgs;
      });

      // Delay based on length of word or punctuation
      const delay = words[i].length > 3 ? 20 : 10;
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    // Auto-speak if enabled
    if (settings.autoSpeak && settings.voiceEnabled) {
      handleOnSpeak(fullContent, selectedAgent);
    }
  };


  const handleSendMessage = async (messageText = null) => {
    const messageToSend = messageText || inputMessage.trim();
    if (!messageToSend || isLoading) return;

    if (viewMode === 'history') setViewMode('chat');


    // Refresh current URL context immediately before sending
    setCurrentUrl(window.location.pathname);

    // Track conversation start
    if (!conversationStartTime) {
      setConversationStartTime(new Date());
    }

    // Track message analytics
    setMessageCount(prev => prev + 1);
    analyticsService.trackEngagement('message_sent', 1);

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: messageToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    if (!messageText) setInputMessage('');

    // ONBOARDING LOGIC (Guided Flow)
    if (isOnboarding) {
      // 1. Special End-of-Flow Handling (Waiting for Yes/No to Executive Offer)
      if (onboardingStep === -1) {
        if (messageToSend.toLowerCase().includes('yes') || messageToSend.toLowerCase().includes('haan')) {
          setLeadFormAgent(selectedAgent || groupData);
          setShowLeadForm(true);
          setIsOnboarding(false);

          await streamAIResponse("Bilkul! Main aapke liye connect karne ka form open kar raha hoon. ✨ Isko fill karein aur hamari team aapko jald hi contact karegi.", {});
        } else {
          setIsOnboarding(false);
          await streamAIResponse("Koi baat nahi! Hum yahan aapki chat mein madad ke liye hamesha hain. Aap apna sawal pooch sakte hain.", {});
        }
        return;
      }

      // 2. Standard Question Handling
      const currentQuestion = onboardingQuestions[onboardingStep];
      const updatedAnswers = {
        ...onboardingAnswers,
        [currentQuestion.question_text]: messageToSend
      };
      setOnboardingAnswers(updatedAnswers);

      setIsTyping(true);
      setTimeout(async () => {
        setIsTyping(false);

        // Find Next Question based on Branching Logic
        let nextIndex = onboardingQuestions.findIndex((q, i) => i > onboardingStep && q.parent_answer === messageToSend);

        if (nextIndex === -1) {
          nextIndex = onboardingQuestions.findIndex((q, i) => i > onboardingStep && !q.parent_answer);
        }

        if (nextIndex !== -1) {
          setOnboardingStep(nextIndex);
          const nextQuestion = onboardingQuestions[nextIndex];

          await streamAIResponse(`${nextQuestion.question_text}`, {});
        } else {
          // END OF FLOW: Offer Executive Connection
          setOnboardingStep(-1);
          await streamAIResponse("Bohat shukriya! Saari jaankari mil gayi hai. ✨\n\nKya aap hamare kisi **Executive** se apna project discuss karna chahenge? Neeche diye gaye options chunein:", { isEndAction: true });
        }
      }, 1000);
      return;
    }

    setIsTyping(true);
    setIsLoading(true);
    const responseStartTime = Date.now();

    try {
      // Main AI Response Call (Consolidated)
      const aiResponseData = await getAIResponse(messageToSend, window.location.pathname);
      const responseTime = Date.now() - responseStartTime;

      // Track AI performance
      analyticsService.trackAIPerformance({
        responseTime,
        tokenCount: aiResponseData.tokenCount || messageToSend.length + (aiResponseData.content?.length || 0),
        confidence: aiResponseData.confidence || 0.8,
        model: 'gemini-1.5-flash',
        success: true
      });

      // 1. Handle Capacity & Queue States (Priority 1)
      if (aiResponseData.action === 'WAITING_IN_QUEUE') {
        const queueMsg = {
          id: Date.now() + 1,
          type: 'ai',
          content: aiResponseData.content || (groupData?.fallback_message) || "Our experts are currently busy. Please wait a moment.",
          timestamp: new Date(),
          isQueueMsg: true
        };
        setMessages(prev => [...prev, queueMsg]);
        setIsTyping(false);
        setIsLoading(false);
        return;
      }

      if (aiResponseData.action === 'OFFLINE_MODE') {
        const offlineMsg = {
          id: Date.now() + 1,
          type: 'ai',
          content: aiResponseData.content || (groupData?.fallback_message) || "Our team is currently offline. Please leave a message.",
          timestamp: new Date()
        };
        setMessages(prev => [...prev, offlineMsg]);
        setIsTyping(false);
        setIsLoading(false);
        return;
      }

      // 2. Handle State Updates (Agent Switch, Conversation ID)
      if (aiResponseData.conversation_id) setConversationId(aiResponseData.conversation_id);
      if (aiResponseData.visitor_id) setVisitorId(aiResponseData.visitor_id);

      if (aiResponseData.agent_info && (!selectedAgent || aiResponseData.agent_info.id !== selectedAgent.id)) {
        const newAgent = aiResponseData.agent_info;
        const switchMsg = {
          id: Date.now() + 1,
          type: 'system',
          content: `🔄 Switching to ${newAgent.name} (${newAgent.sub_title || 'Expert'})...`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, switchMsg]);
        setSelectedAgent(newAgent);
        localStorage.setItem('chatbot_agent_id', newAgent.id);
        showToast(`Connected to ${newAgent.name}`, 'info');
      }

      // 3. Final Response Streaming
      await streamAIResponse(aiResponseData.content || "I'm processing your request...", {
        ragUsed: aiResponseData.ragUsed,
        relevantDocuments: aiResponseData.relevantDocuments
      });

      // 4. Lead Form Escalation (Priority 2)
      if (aiResponseData.action === 'SHOW_FORM' && !isOnboarding) {
        setLeadFormAgent(selectedAgent || groupData);
        setTimeout(() => setShowLeadForm(true), 1000);
      }

      // 5. Natural Escalation (After N messages)
      const escalationThreshold = selectedAgent?.escalation_after_messages || 4;
      const currentUserMsgCount = messages.filter(m => m.type === 'user').length + 1;

      if (
        selectedAgent &&
        !escalationOffered &&
        !isOnboarding &&
        currentUserMsgCount >= escalationThreshold &&
        aiResponseData.action !== 'SHOW_FORM'
      ) {
        setTimeout(() => {
          const offerMsg = {
            id: Date.now() + 2,
            type: 'ai',
            content: `I hope I've been helpful! 😊 Would you like me to connect you with one of our **executives** for a more personalized discussion about your specific needs?`,
            timestamp: new Date(),
            isEscalationOffer: true
          };
          setMessages(prev => [...prev, offerMsg]);
          setEscalationOffered(true);
        }, 1500);
      }

      // 6. Auto-speak & RAG Notifications
      if (settings.autoSpeak && settings.voiceEnabled && speechSupport.textToSpeech) {
        try {
          setIsSpeaking(true);
          await enhancedVoiceService.speak(aiResponseData.content, {
            voice: selectedAgent?.voice_id || 'en-US-AriaNeural',
            rate: selectedAgent?.tts_rate || 1.1,
            pitch: selectedAgent?.tts_pitch || 1.0,
            volume: selectedAgent?.tts_volume || 0.8
          });
          setIsSpeaking(false);
        } catch (speechError) {
          setIsSpeaking(false);
          console.error('TTS Error:', speechError);
        }
      }

      if (aiResponseData.ragUsed && aiResponseData.relevantDocuments?.length > 0) {
        showToast(`📚 Response enhanced with ${aiResponseData.relevantDocuments.length} document(s)`, 'info');
      }

      if (isMinimized) {
        setHasNewMessage(true);
      }

    } catch (error) {
      console.error('Message handling error:', error);
      const errorResponse = {
        id: Date.now() + 1,
        type: 'ai',
        content: "I apologize, but I'm experiencing some technical difficulties. Please try again.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorResponse]);
      showToast('Error processing message. Please try again.', 'error');
    } finally {
      setIsTyping(false);
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action) => {
    const actionMessages = {
      help: 'How can you help me?',
      document: 'Tell me about your document analysis capabilities',
      analysis: 'What AI analysis features do you offer?',
      ideas: 'I need some creative ideas and inspiration'
    };

    setInputMessage(actionMessages[action]);
    setTimeout(() => handleSendMessage(), 100);
  };
  const toggleChatbot = () => {
    console.log('Toggling chatbot. Current state:', { isOpen, isMinimized });
    if (isOpen) {
      // Track conversation completion when closing
      try {
        if (conversationStartTime && messageCount > 0) {
          const duration = (Date.now() - conversationStartTime.getTime()) / 1000;
          analyticsService.trackConversation({
            duration,
            messageCount,
            voiceUsed: voiceUsageCount > 0,
            documentsUsed: documentsUsedInSession,
            sessionId
          });
        }
      } catch (err) {
        console.error('Analytics tracking failed:', err);
      }

      // Reset conversation tracking on close
      setConversationStartTime(null);
      setMessageCount(0);
      setVoiceUsageCount(0);
      setDocumentsUsedInSession(false);
    }

    setIsOpen(!isOpen);
    if (!isOpen) {
      setHasNewMessage(false);
      setShowProactiveBubble(false);
      setIsExpanded(false); // Reset to floating mode when re-opening
    }
  };

  const minimizeChatbot = () => {
    // Don't end conversation when minimizing, just hide
    setIsMinimized(true);
    setIsOpen(false);
  };

  const formatTime = (timestamp) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(timestamp);
  };
  const exportChat = () => {
    const chatText = messages.map(msg =>
      `${msg.type === 'user' ? 'You' : 'AI Assistant'} (${formatTime(msg.timestamp)}):\n${msg.content}\n`
    ).join('\n');

    const blob = new Blob([chatText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `real-it-solutions-ai-chat-export-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast('Chat exported successfully!', 'success');
  };
  const clearChat = () => {
    if (confirm('Are you sure you want to clear this chat? This action cannot be undone.')) {
      setMessages([
        {
          id: 1,
          type: 'ai',
          content: 'Hello! 👋 I\'m your Real IT Solutions AI assistant. How can I help you today?',
          timestamp: new Date()
        }
      ]);
      setSuggestions([]);
      showToast('Chat cleared successfully!', 'info');
    }
  };  // Voice Control Functions
  const handleVoiceToggle = async () => {
    if (!speechSupport.speechToText) {
      showToast('Speech recognition is not supported in this browser', 'error');
      return;
    }

    if (isListening) {
      enhancedVoiceService.stopListening();
      setIsListening(false);
      analyticsService.trackVoiceUsage('stt_end');
    } else {
      try {
        enhancedVoiceService.startListening((final, interim) => {
          if (final) {
            setInputMessage(final);
            setIsListening(false);
            handleSendMessage(final);
          }
        }, (err) => {
          setVoiceError(err);
          setIsListening(false);
          showToast(`Voice error: ${err}`, 'error');
        });
        setVoiceUsageCount(prev => prev + 1);
        analyticsService.trackVoiceUsage('stt_start');
        analyticsService.trackEngagement('voice_used', 1);
        showToast('🎤 Listening... Speak now!', 'info');
      } catch (error) {
        showToast(`Voice error: ${error.message}`, 'error');
        setVoiceError(error.message);
      }
    }
  };

  const handleSpeakResponse = async (text) => {
    // Note: We skip the !speechSupport.textToSpeech check here because 
    // we have backend streaming which works regardless of browser native support.

    if (isSpeaking) {
      enhancedVoiceService.stopSpeaking();
      setIsSpeaking(false);
      return;
    }

    try {
      setIsSpeaking(true);
      await enhancedVoiceService.speak(text, {
        voice: selectedAgent?.voice_id || 'en-US-AriaNeural',
        rate: selectedAgent?.tts_rate || 1.0,
        pitch: selectedAgent?.tts_pitch || 1.0,
        volume: selectedAgent?.tts_volume || 1.0
      });
      setIsSpeaking(false);
    } catch (error) {

      setIsSpeaking(false);
      showToast(`TTS error: ${error.message}`, 'error');
    }
  };

  const startConversationMode = async () => {
    if (!speechSupport.fullSupport) {
      showToast('Full voice conversation requires both speech recognition and synthesis', 'error');
      return;
    }

    try {
      setVoiceModeActive(true);
      const conversation = await enhancedVoiceService.startConversationMode();
      showToast('🗣️ Conversation mode active! Speak freely.', 'success');

      // Store the stop function for later use
      window.stopConversation = conversation.stop;
    } catch (error) {
      setVoiceModeActive(false);
      showToast(`Conversation mode error: ${error.message}`, 'error');
    }
  };

  const stopConversationMode = () => {
    if (window.stopConversation) {
      window.stopConversation();
      window.stopConversation = null;
    }
    setVoiceModeActive(false);
    setIsListening(false);
    setIsSpeaking(false);
    showToast('Conversation mode stopped', 'info');
  };

  // Voice Test Functions
  const testVoiceFeatures = async () => {
    const ttsResult = await enhancedVoiceService.testTTS();
    const sttResult = await enhancedVoiceService.testSTT();

    showToast(`TTS: ${ttsResult.success ? 'Working' : 'Failed'}, STT: ${sttResult.success ? 'Working' : 'Failed'}`,
      ttsResult.success && sttResult.success ? 'success' : 'warning');
  };

  const hideEntirely = (e) => {
    e.stopPropagation();
    if (confirm('Do you want to completely remove the AI Assistant for this session?')) {
      setIsRemoved(true);
      setIsOpen(false);
    }
  };

  if (isRemoved) return null;

  return (
    <div className="chatbot-wrapper group">
      <ToastContainer />
      {/* Enhanced Floating Chat Button */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="fixed bottom-6 right-6 z-50 flex flex-col items-center space-y-3"
      >
        {/* Proactive "Peek-a-boo" Bubble */}
        <AnimatePresence>
          {showProactiveBubble && !isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.8 }}
              onClick={toggleChatbot}
              className="relative mb-2 cursor-pointer group"
            >
              <div className="bg-white/95 backdrop-blur-md px-5 py-4 rounded-[2rem] shadow-2xl border border-white/50 max-w-[220px] relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-right" style={{ backgroundImage: `linear-gradient(to right, ${selectedAgent?.color_scheme || '#3b82f6'}, transparent)` }} />

                <div className="flex items-start gap-3">
                  {selectedAgent?.image_url && (
                    <img src={selectedAgent.image_url} alt="" className="w-8 h-8 rounded-full object-cover border border-slate-100" />
                  )}
                  <p className="text-[13px] font-medium text-slate-800 leading-tight">
                    {selectedAgent?.greeting_message?.slice(0, 50) || `Hi! I'm ${selectedAgent?.name || 'here'} to help you. Shall we chat?`}
                  </p>
                </div>

                {/* Arrow */}
                <div className="absolute -bottom-2 right-8 w-4 h-4 bg-white/95 border-b border-r border-slate-100 rotate-45" />

                {/* Close Button for Proactive Bubble */}
                <button
                  onClick={(e) => { e.stopPropagation(); setShowProactiveBubble(false); }}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center hover:bg-slate-200 transition-all shadow-sm opacity-0 group-hover:opacity-100"
                >
                  <Icon name="X" size={10} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {!isOpen && (
            <motion.button
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              onClick={hideEntirely}
              className="chatbot-remove-btn p-2 bg-red-500/80 hover:bg-red-600 text-white rounded-full shadow-lg backdrop-blur-sm"
              title="Remove Assistant"
            >
              <Icon name="Trash2" size={14} />
            </motion.button>
          )}
        </AnimatePresence>

        <motion.button
          onClick={toggleChatbot}
          className="chatbot-floating-button relative w-16 h-16 rounded-2xl transition-all duration-300 flex items-center justify-center cursor-pointer overflow-visible shadow-xl border"
          style={{ backgroundColor: selectedAgent?.color_scheme || '#2563eb', boxShadow: `0 10px 15px -3px ${selectedAgent?.color_scheme}4d`, borderColor: selectedAgent?.color_scheme ? `${selectedAgent.color_scheme}80` : '#60a5fa' }}
          whileHover={{ scale: 1.05, y: -4 }}
          whileTap={{ scale: 0.9 }}
        >
          {/* Main Icon */}
          <motion.div
            animate={{ rotate: isOpen ? 180 : 0, scale: isOpen ? 0.8 : 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="relative z-10 flex items-center justify-center"
          >
            {isOpen ? (
              <Icon name="X" size={24} className="text-white" />
            ) : (
              <div className="relative">
                <Icon name="Bot" size={32} className="text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]" />
              </div>
            )}
          </motion.div>

          {/* Notification Badge */}
          <AnimatePresence>
            {hasNewMessage && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -top-2 -right-2 px-2 py-0.5 bg-red-500 rounded-full flex items-center justify-center border-2 border-white shadow-lg z-20"
              >
                <span className="text-[10px] text-white font-bold tracking-tighter">!</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      </motion.div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={isExpanded ? {
              opacity: 1,
              y: 0,
              scale: 1,
              width: 'min(500px, 100vw)',
              height: 'calc(100vh - 48px)',
              bottom: '24px',
              right: '24px',
              borderRadius: '24px'
            } : {
              opacity: 1,
              y: 0,
              scale: 1,
              width: '480px',
              height: 'calc(100vh - 120px)',
              maxHeight: '750px',
              bottom: '100px',
              right: '24px',
              borderRadius: '24px'
            }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 200, damping: 25 }}
            className="fixed z-50 bg-white shadow-2xl flex flex-col overflow-hidden border border-slate-200"
          >
            {/* Compact Professional Header */}
            <div
              className="chatbot-header-premium p-4 pb-3 text-white relative shadow-md transition-colors duration-500"
              style={{ backgroundColor: selectedAgent?.color_scheme || '#2563eb' }}
            >
              <div className="flex items-center justify-between relative z-10">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center border border-white/30 shadow-inner overflow-hidden"
                      style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
                    >
                      {selectedAgent?.image_url ? (
                        <img src={selectedAgent.image_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Icon name="Bot" size={22} color="white" />
                      )}
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 border-2 border-white rounded-full shadow-sm" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg tracking-tight text-white leading-tight">
                      {selectedAgent ? selectedAgent.name : 'Assistant'}
                    </h3>
                    <div className="flex items-center space-x-1.5 text-[10px] text-blue-100/70 font-bold uppercase tracking-wider">
                      <span className="block w-1.5 h-1.5 bg-green-400 rounded-full" />
                      <span>{selectedAgent?.sub_title || 'Expert Agent'}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-1">
                  <motion.button whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }} whileTap={{ scale: 0.9 }} onClick={() => setIsExpanded(!isExpanded)} className="p-2 rounded-lg transition-all" title={isExpanded ? "Float" : "Expand"}><Icon name={isExpanded ? "Minimize2" : "Maximize2"} size={18} /></motion.button>
                  <motion.button whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }} whileTap={{ scale: 0.9 }} onClick={() => setShowSettings(true)} className="p-2 rounded-lg transition-all" title="Settings"><Icon name="Settings" size={18} /></motion.button>
                  <motion.button whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.1)' }} whileTap={{ scale: 0.9 }} onClick={toggleChatbot} className="p-2 rounded-lg transition-all" title="Close"><Icon name="X" size={18} /></motion.button>
                </div>
              </div>

              {/* Compact Toolbar */}
              <div className="flex items-center justify-around mt-3 pt-2 border-t border-white/10 relative z-10">
                <HeaderAction
                  icon={viewMode === 'history' ? "MessageSquare" : "Clock"}
                  label={viewMode === 'history' ? "Chat" : "History"}
                  onClick={() => {
                    if (viewMode === 'history') setViewMode('chat');
                    else {
                      setViewMode('history');
                      fetchHistoryList();
                    }
                  }}
                  active={viewMode === 'history'}
                />
                <HeaderAction icon="PlusCircle" label="New" onClick={handleStartNewChat} />
                <HeaderAction icon="Upload" label="File" onClick={() => setShowFileUpload(!showFileUpload)} active={showFileUpload} />
                <HeaderAction icon="Mic" label="Voice" onClick={() => setShowEnhancedVoicePanel(!showEnhancedVoicePanel)} active={showEnhancedVoicePanel} />
                <HeaderAction icon="Download" label="Save" onClick={exportChat} />
              </div>

            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden flex flex-col bg-slate-50/50">
              {/* Onboarding Progress Bar */}
              {isOnboarding && onboardingQuestions.length > 0 && (
                <div className="px-4 py-2 bg-white border-b border-slate-100">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Step {onboardingStep + 1} of {onboardingQuestions.length}
                    </span>
                    <span className="text-[10px] font-bold text-blue-500">
                      {Math.round(((onboardingStep + 1) / onboardingQuestions.length) * 100)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${((onboardingStep + 1) / onboardingQuestions.length) * 100}%` }}
                      className="h-full bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.5)]"
                    />
                  </div>
                </div>
              )}

              {/* File Upload Area */}
              <AnimatePresence>
                {showFileUpload && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="bg-white border-b overflow-hidden px-4 py-3">
                    <FileUpload onFileUpload={handleFileUpload} onFileRemove={handleFileRemove} uploadedFiles={uploadedDocuments} maxFiles={5} sessionId={sessionId} />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex-1 overflow-y-auto p-5 space-y-6 chatbot-scroll-premium" style={{ scrollBehavior: 'smooth' }}>
                {viewMode === 'chat' ? (
                  <>
                    {messages.map((message, index) => (
                      <MessageBubble
                        key={message.id}
                        message={message}
                        isLast={index === messages.length - 1}
                        selectedAgent={selectedAgent}
                        onSpeak={handleSpeakResponse}
                        isSpeakingGlobal={isSpeaking}
                      />
                    ))}
                    {isTyping && <TypingIndicator />}
                  </>
                ) : (
                  <div className="space-y-4 py-2">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Icon name="History" size={14} /> Recent Conversations
                    </h4>
                    {isFetchingHistory ? (
                      <div className="flex flex-col items-center justify-center py-10 space-y-3">
                        <div className="w-8 h-8 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
                        <p className="text-xs text-slate-400 font-medium">Loading history...</p>
                      </div>
                    ) : historyConversations.length === 0 ? (
                      <div className="text-center py-10">
                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                          <Icon name="MessageSquare" size={20} className="text-slate-300" />
                        </div>
                        <p className="text-sm text-slate-500 font-medium">No history found</p>
                        <p className="text-xs text-slate-400 mt-1">Start a new chat to see it here.</p>
                      </div>
                    ) : (
                      historyConversations.map((conv) => (
                        <motion.button
                          key={conv.id}
                          whileHover={{ scale: 1.02, x: 4 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleLoadConversation(conv.id)}
                          className={`w-full text-left p-4 rounded-2xl border transition-all group ${conversationId === conv.id
                            ? 'bg-blue-50 border-blue-200 shadow-sm'
                            : 'bg-white border-slate-100 hover:border-blue-200 hover:shadow-md'
                            }`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className={`text-[10px] font-bold uppercase tracking-tighter ${conversationId === conv.id ? 'text-blue-500' : 'text-slate-400'}`}>
                              {new Date(conv.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </span>
                            {conversationId === conv.id && (
                              <span className="flex items-center gap-1 text-[9px] font-bold text-blue-500 bg-blue-100 px-1.5 py-0.5 rounded-full uppercase">
                                Active
                              </span>
                            )}
                          </div>
                          <h5 className={`text-sm font-bold truncate ${conversationId === conv.id ? 'text-blue-900' : 'text-slate-700'}`}>
                            {conv.title || 'Untitled Conversation'}
                          </h5>
                          <div className="flex items-center gap-3 mt-2">
                            <span className="text-[10px] text-slate-400 flex items-center gap-1">
                              <Icon name="MessageCircle" size={10} />
                              {conv.message_count || 0} messages
                            </span>
                          </div>
                        </motion.button>
                      ))
                    )}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>


              {/* Suggestion & Input Panel */}
              <div className="chatbot-input-container p-3 pb-4 bg-white border-t border-slate-100">
                <AnimatePresence>
                  {/* Onboarding Options (Guided Flow Buttons) */}
                  {isOnboarding && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="flex flex-wrap gap-2 mb-3 px-1"
                    >
                      {/* Branching Question Options */}
                      {onboardingStep !== -1 && onboardingQuestions[onboardingStep]?.question_type === 'options' && (
                        JSON.parse(onboardingQuestions[onboardingStep].options_json || '[]').map((option, i) => (
                          <motion.button
                            key={i}
                            whileHover={{ scale: 1.05, y: -2 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleSendMessage(option)}
                            className="px-4 py-2 bg-blue-50 border border-blue-200 text-blue-700 rounded-xl text-xs font-bold hover:bg-blue-100 transition-all shadow-sm"
                          >
                            {option}
                          </motion.button>
                        ))
                      )}

                      {/* End of Flow: Yes/No Buttons */}
                      {onboardingStep === -1 && (
                        <>
                          <motion.button
                            whileHover={{ scale: 1.05, y: -2 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleSendMessage("Yes, connect me!")}
                            className="px-6 py-2 bg-green-500 text-white rounded-xl text-xs font-bold hover:bg-green-600 transition-all shadow-md shadow-green-200 flex items-center gap-2"
                          >
                            <Icon name="UserCheck" size={14} /> Yes, Connect
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.05, y: -2 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleSendMessage("No, thank you")}
                            className="px-6 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all shadow-sm"
                          >
                            No, it's okay
                          </motion.button>
                        </>
                      )}
                    </motion.div>
                  )}

                  {/* Suggestions (Original AI Suggestions) */}
                  {!isOnboarding && suggestions.length > 0 && !isTyping && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="flex flex-wrap gap-2 mb-3">
                      {suggestions.slice(0, 3).map((s, i) => (
                        <motion.button
                          key={i}
                          whileHover={{ scale: 1.05, y: -2, backgroundColor: '#eff6ff' }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => { setInputMessage(s); setTimeout(handleSendMessage, 50); }}
                          className="px-3 py-1.5 bg-white border border-blue-100 text-blue-600 rounded-xl text-[11px] font-bold hover:border-blue-300 transition-all shadow-sm flex items-center gap-1.5"
                        >
                          <Icon name="MessageSquare" size={12} className="opacity-70" />
                          {s}
                        </motion.button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="relative group/input">
                  <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1.5 shadow-sm focus-within:bg-white focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-500/5 transition-all">
                    <input
                      ref={inputRef}
                      type="text"
                      className="flex-1 bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-slate-400"
                      placeholder={isOnboarding ? "Type your answer here..." : "Ask me anything..."}
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    />
                    <div className="flex items-center space-x-1">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={isListening ? stopVoiceInput : startVoiceInput}
                        className={`p-2 rounded-lg transition-all ${isListening ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50'}`}
                        title="Voice Input"
                      >
                        <Icon name={isListening ? "MicOff" : "Mic"} size={18} />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleSendMessage()}
                        disabled={!inputMessage.trim() || isLoading}
                        className="p-2 bg-blue-600 text-white rounded-lg shadow-lg shadow-blue-500/30 disabled:opacity-50 disabled:shadow-none"
                      >
                        {isLoading ? (
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <Icon name="Send" size={18} />
                        )}
                      </motion.button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ChatbotSettings
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onSettingsChange={setSettings}
        agents={agents}
        selectedAgentId={selectedAgent?.id}
        onSelectAgent={(agent) => {
          setSelectedAgent(agent);
          initializeOnboarding(agent);
          // Save preference
          localStorage.setItem('chatbot_agent_id', agent.id);
        }}
      />

      <LeadFormModal
        isOpen={showLeadForm}
        onClose={() => setShowLeadForm(false)}
        agent={leadFormAgent}
        conversationId={conversationId}
        onSubmit={(data) => {
          showToast("Access request submitted successfully!", "success");
          setMessages(prev => [...prev, {
            id: Date.now(),
            type: 'ai',
            content: "Thank you! I've logged your request for review. Is there anything else I can help you with?",
            timestamp: new Date()
          }]);
        }}
      />


    </div>
  );
};

export default EnhancedFloatingChatbot;
