import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Icon from 'components/AppIcon';
import Header from 'components/ui/Header';
import ProjectSelector from 'components/ui/ProjectSelector';
import MessageBubble from './components/MessageBubble';
import VoiceInterface from './components/VoiceInterface';
import DocumentPanel from './components/DocumentPanel';
import TypingIndicator from './components/TypingIndicator';
import { apiService } from 'services/apiService';
import { useAuth } from 'context/AuthContext';
import { voiceService } from 'services/voiceService';
import { motion } from 'framer-motion';

const ChatInterface = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showDocumentPanel, setShowDocumentPanel] = useState(false);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [stagedFiles, setStagedFiles] = useState([]);
  const [conversationTitle, setConversationTitle] = useState('New Conversation');
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [currentAgent, setCurrentAgent] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [sttError, setSttError] = useState(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  const initialMessage = {
    id: 1,
    type: 'ai',
    content: `Hello! I'm your AI assistant. I can help you analyze documents, answer questions, and provide insights for your projects.\n\nHow can I assist you today?`,
    timestamp: new Date(),
    citations: []
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const projectsData = await apiService.getProjects();
      const allProjects = [{ id: 0, name: 'General AI', description: 'Chat without project context' }, ...projectsData];
      setProjects(allProjects);

      const searchParams = new URLSearchParams(location.search);
      const projectIdParam = searchParams.get('projectId');
      const conversationIdParam = searchParams.get('conversationId');

      // Handle agent from state (navigation from Agents page)
      const agentIdParam = location.state?.agentId;

      if (agentIdParam) {
        try {
          const agentData = await apiService.getAgent(agentIdParam);
          setCurrentAgent(agentData);
          setConversationTitle(agentData.name);

          if (agentData.greeting_message) {
            setMessages([{
              id: 1,
              type: 'ai',
              content: agentData.greeting_message,
              timestamp: new Date(),
              citations: [],
              voice_id: agentData.voice_id,
              voice_rate: agentData.tts_rate,
              voice_pitch: agentData.tts_pitch,
              voice_volume: agentData.tts_volume
            }]);

          } else {
            setMessages([initialMessage]);
          }
        } catch (error) {
          console.error('Failed to load agent details:', error);
          setMessages([initialMessage]);
        }
      } else if (conversationIdParam) {
        loadConversation(parseInt(conversationIdParam));
      } else {
        setMessages([initialMessage]);
      }

      if (projectIdParam) {
        const proj = allProjects.find(p => p.id === parseInt(projectIdParam));
        if (proj) setSelectedProject(proj);
      } else {
        setSelectedProject(allProjects[0]);
      }
    } catch (error) {
      console.error('Initial load failed:', error);
    }
  };

  const loadConversation = async (id) => {
    try {
      const data = await apiService.getConversationDetail(id);
      setCurrentConversationId(data.id);
      setConversationTitle(data.title);

      const loadedMessages = data.messages.map(m => ({
        id: m.id,
        type: m.role === 'user' ? 'user' : 'ai',
        content: m.content,
        timestamp: new Date(m.created_at),
        citations: m.citations ? JSON.parse(m.citations) : []
      }));

      if (data.agent_id) {
        try {
          const agentData = await apiService.getAgent(data.agent_id);
          setCurrentAgent(agentData);
        } catch (error) {
          console.error('Failed to load agent for conversation:', error);
        }
      }

      setMessages(loadedMessages.length > 0 ? loadedMessages : [initialMessage]);
    } catch (error) {
      console.error('Failed to load conversation:', error);
      setMessages([initialMessage]);
    }
  };

  useEffect(() => {
    if (selectedProject) {
      loadDocuments(selectedProject.id);
      if (!currentConversationId) {
        setConversationTitle(selectedProject.name);
      }
    }
  }, [selectedProject]);

  const loadDocuments = async (projectId) => {
    try {
      const data = await apiService.getDocuments(projectId);
      setDocuments(data);
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleListening = () => {
    if (isListening) {
      voiceService.stopListening();
      setIsListening(false);
    } else {
      setSttError(null);
      voiceService.startListening(
        (transcript, isFinal) => {
          setInputMessage(transcript);
        },
        (error) => {
          console.error('STT Error:', error);
          setSttError(error);
          setIsListening(false);
          // Auto-clear error after 3 seconds
          setTimeout(() => setSttError(null), 3000);
        },
        () => setIsListening(false),
        () => setIsListening(true)
      );
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !selectedProject) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    const currentInput = inputMessage;
    try {
      // 1. Upload staged files if any
      if (stagedFiles.length > 0) {
        setIsTyping(true);
        const uploadPromises = stagedFiles.map(file =>
          apiService.uploadFile(file, selectedProject.id, selectedProject.id === 0)
        );
        await Promise.all(uploadPromises);
        setStagedFiles([]);
        loadDocuments(selectedProject.id);
      }

      // 2. Clear input and show user message
      setInputMessage('');
      setMessages(prev => [...prev, userMessage]);
      setIsTyping(true);

      // 3. Send message to AI
      // Pass chat history for context
      const history = messages.slice(-5).map(m => ({
        role: m.type === 'ai' ? 'assistant' : 'user',
        content: m.content
      }));

      const data = await apiService.chat(
        selectedProject?.id || 0,
        currentInput,
        history,
        currentConversationId,
        currentAgent?.id
      );

      if (data.conversation_id && !currentConversationId) {
        setCurrentConversationId(data.conversation_id);
        // Dispatch event for history realtime update
        window.dispatchEvent(new CustomEvent('refresh-history'));
      }

      const aiResponse = {
        id: Date.now() + 1,
        type: 'ai',
        content: data.response,
        timestamp: new Date(),
        citations: data.context_used || [],
        voice_id: currentAgent?.voice_id,
        voice_rate: currentAgent?.tts_rate,
        voice_pitch: currentAgent?.tts_pitch,
        voice_volume: currentAgent?.tts_volume
      };


      setMessages(prev => [...prev, aiResponse]);
    } catch (error) {
      console.error('AI request failed:', error);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'ai',
        content: "I'm sorry, I encountered an error processing your request.",
        timestamp: new Date(),
        error: true
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleClearChat = async () => {
    // Cleanup temporary files for General AI
    if (selectedProject?.id === 0) {
      try {
        await apiService.cleanupTemporaryFiles(0);
      } catch (error) {
        console.error('Cleanup failed:', error);
      }
    }
    setMessages([initialMessage]);
    setCurrentConversationId(null);
    setCurrentAgent(null);
    setSelectedProject(projects[0]);
    setConversationTitle(projects[0]?.name || 'General AI');
    setStagedFiles([]);
    navigate('/chat-interface', { replace: true });
  };

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setStagedFiles(prev => [...prev, ...files]);
    e.target.value = null;
  };

  const removeStagedFile = (index) => {
    setStagedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    const validFiles = files.filter(file =>
      file.name.endsWith('.pdf') || file.name.endsWith('.txt') || file.name.endsWith('.docx')
    );
    setStagedFiles(prev => [...prev, ...validFiles]);
  };

  const handleProjectChange = (project) => {
    setSelectedProject(project);
    setCurrentConversationId(null);
    setMessages([initialMessage]);
  };

  return (
    <div
      className="flex flex-col h-screen bg-[#F8FAFC] relative overflow-hidden"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className={`absolute inset-0 bg-[#3B82F6]/5 z-50 flex items-center justify-center transition-all duration-300 ${isDragging ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <div className="bg-white p-12 rounded-2xl border-2 border-dashed border-[#3B82F6] text-center" style={{ boxShadow: '0 10px 25px rgba(15, 23, 42, 0.05)' }}>
          <Icon name="Upload" size={56} className="text-[#3B82F6] mx-auto mb-4 animate-bounce" />
          <h3 className="text-xl font-bold text-[#0F172A]">Drop files to upload</h3>
          <p className="text-[#64748B] mt-2 text-sm">PDF, TXT, and DOCX files supported</p>
        </div>
      </div>
      <Header />

      <div className="flex flex-1 overflow-hidden pt-16">
        <main className={`flex-1 flex flex-col transition-all duration-500 ease-in-out ${showDocumentPanel ? 'mr-96' : ''}`}>
          <div className="flex items-center justify-between px-8 py-5 border-b border-[#E2E8F0] bg-white sticky top-0 z-20" style={{ boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)' }}>
            <div className="flex items-center gap-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: currentAgent?.color_scheme || '#3B82F6' }}
              >
                <Icon name={currentAgent ? "Bot" : "MessageSquare"} size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0F172A] tracking-tight">
                  {currentAgent ? currentAgent.name : conversationTitle}
                </h2>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-[#22C55E] rounded-full animate-pulse"></span>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    {currentAgent ? 'Autonomous Agent Active' : 'Ready to assist'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ProjectSelector
                projects={projects}
                selectedProject={selectedProject}
                onSelectProject={handleProjectChange}
                className="w-64"
              />

              <div className="flex items-center p-1 bg-[#F1F5F9] rounded-xl">
                <button
                  onClick={handleClearChat}
                  className="p-2 text-[#64748B] hover:text-[#3B82F6] hover:bg-white rounded-lg transition-all duration-200"
                  title="Clear Chat"
                >
                  <Icon name="RefreshCw" size={18} />
                </button>
                <button
                  onClick={() => setShowDocumentPanel(!showDocumentPanel)}
                  className={`p-2 rounded-lg transition-all duration-200 ${showDocumentPanel ? 'bg-[#3B82F6] text-white' : 'text-[#64748B] hover:text-[#3B82F6] hover:bg-white'}`}
                  title="Context Documents"
                >
                  <Icon name="Files" size={18} />
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6 bg-[#F8FAFC]">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                isAi={message.type === 'ai'}
              />
            ))}
            {isTyping && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>

          <div className="px-8 py-6 bg-white border-t border-[#E2E8F0]">
            <div className="max-w-[900px] mx-auto">
              {/* Staged Files Preview */}
              {stagedFiles.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {stagedFiles.map((file, index) => (
                    <div key={index} className="flex items-center gap-2 bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-1.5 rounded-lg">
                      <Icon name="File" size={14} className="text-[#3B82F6]" />
                      <span className="text-xs font-medium text-[#0F172A] truncate max-w-[150px]">{file.name}</span>
                      <button
                        onClick={() => removeStagedFile(index)}
                        className="text-[#94A3B8] hover:text-[#EF4444] transition-colors p-0.5"
                      >
                        <Icon name="X" size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="relative flex items-end gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-3 focus-within:ring-2 focus-within:ring-[#3B82F6]/20 focus-within:border-[#93C5FD] transition-all duration-250">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  multiple
                  accept=".pdf,.txt,.docx"
                />

                <button
                  onClick={handleFileClick}
                  className="p-2.5 text-[#64748B] hover:text-[#3B82F6] hover:bg-[#EFF6FF] rounded-xl transition-all duration-250 flex-shrink-0"
                  title="Upload Context Document"
                >
                  <Icon name="Plus" size={20} />
                </button>

                <button
                  onClick={toggleListening}
                  className={`p-2.5 rounded-xl transition-all duration-250 flex-shrink-0 relative ${isListening ? 'bg-[#EF4444] text-white' : 'text-[#64748B] hover:text-[#3B82F6] hover:bg-[#EFF6FF]'}`}
                  title={isListening ? "Stop Listening" : "Speak to type"}
                >
                  <Icon name={isListening ? "Square" : "Mic"} size={20} />
                  {isListening && (
                    <motion.span
                      initial={{ scale: 0.8, opacity: 0.5 }}
                      animate={{ scale: 1.5, opacity: 0 }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className="absolute inset-0 bg-[#EF4444] rounded-xl"
                    />
                  )}
                  {sttError && (
                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-red-600 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap shadow-lg z-50">
                      {sttError}
                    </div>
                  )}
                </button>

                <textarea
                  ref={textareaRef}
                  rows="1"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Ask anything about your documents..."
                  className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-2 px-2 text-[15px] text-[#0F172A] max-h-40 min-h-[40px] font-medium placeholder-[#94A3B8]"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() && stagedFiles.length === 0}
                  className={`p-2.5 rounded-xl transition-all duration-250 flex-shrink-0 ${inputMessage.trim() || stagedFiles.length > 0 ? 'text-white hover:opacity-90 shadow-sm' : 'bg-[#E2E8F0] text-[#94A3B8] cursor-not-allowed'}`}
                  style={{ backgroundColor: (inputMessage.trim() || stagedFiles.length > 0) ? (currentAgent?.color_scheme || '#3B82F6') : undefined }}
                >
                  <Icon name="ArrowUp" size={20} />
                </button>
              </div>
              <p className="mt-3 text-center text-[11px] text-[#94A3B8]">
                Secure AI Workspace • Powered by RAG
              </p>
            </div>
          </div>
        </main>

        {showDocumentPanel && (
          <DocumentPanel
            documents={documents}
            projectId={selectedProject?.id}
            onClose={() => setShowDocumentPanel(false)}
          />
        )}
      </div>
    </div>
  );
};

export default ChatInterface;