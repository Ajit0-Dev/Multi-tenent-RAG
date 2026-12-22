import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Icon from 'components/AppIcon';
import Avatar from 'components/ui/Avatar';
import AIAvatar from 'components/ui/AIAvatar';
import { useAuth } from 'context/AuthContext';
import enhancedVoiceService from 'services/enhancedVoiceService';

const MessageBubble = ({ message }) => {
  const [showCitations, setShowCitations] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const { user } = useAuth();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const formatTimestamp = (timestamp) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(new Date(timestamp));
  };

  const isUser = message.type === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} group mb-4`}
    >
      <div className={`max-w-[85%] lg:max-w-[75%] flex ${isUser ? 'flex-row' : 'flex-row'} items-start space-x-3`}>
        {/* AI Avatar */}
        {!isUser && <AIAvatar size="md" />}

        <div className={`flex-1 flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          <motion.div
            className={`relative rounded-3xl px-6 py-4 shadow-soft border transition-all duration-500 ${isUser
              ? 'bg-gradient-to-br from-primary to-indigo-700 text-white border-white/10 rounded-tr-none shadow-glow'
              : 'bg-white border-border text-text-primary rounded-tl-none group-hover:shadow-premium'
              }`}
          >
            <div className={`prose prose-sm max-w-none ${isUser ? 'text-white prose-invert' : 'text-text-primary'} leading-relaxed`}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>

            {/* Citations */}
            {!isUser && message.citations && message.citations.length > 0 && (
              <div className="mt-3 pt-3 border-t border-border">
                <button
                  onClick={() => setShowCitations(!showCitations)}
                  className="flex items-center space-x-2 text-xs text-text-secondary hover:text-text-primary transition-colors duration-200"
                >
                  <Icon name="FileText" size={12} />
                  <span>{message.citations.length} source{message.citations.length !== 1 ? 's' : ''}</span>
                  <Icon name={showCitations ? 'ChevronUp' : 'ChevronDown'} size={12} />
                </button>

                <AnimatePresence>
                  {showCitations && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-2 space-y-2 overflow-hidden"
                    >
                      {message.citations.map((citation, index) => (
                        <div key={index} className="bg-secondary-50 border border-secondary-100 rounded-lg p-2 text-[11px]">
                          <div className="flex items-center space-x-2">
                            <Icon name="FileText" size={12} className="text-primary-600" />
                            <span className="font-semibold text-text-primary truncate">{citation.document || citation.filename || `Source ${index + 1}`}</span>
                          </div>
                          {citation.page_content && (
                            <div className="mt-1 text-text-secondary italic line-clamp-2">
                              "{citation.page_content}"
                            </div>
                          )}
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Actions Bar */}
            <div className={`flex items-center space-x-2 mt-2 pt-2 border-t opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${isUser ? 'border-primary-500' : 'border-border'
              }`}>
              <span className={`text-[10px] font-medium ${isUser ? 'text-primary-100' : 'text-text-muted'}`}>
                {formatTimestamp(message.timestamp)}
              </span>
              <div className="flex-1" />

              {!isUser && (
                <motion.button
                  onClick={() => {
                    if (isSpeaking) {
                      enhancedVoiceService.stopSpeaking();
                      setIsSpeaking(false);
                    } else {
                      setIsSpeaking(true);
                      enhancedVoiceService.speak(message.content, {
                        voice: message.voice_id,
                        rate: message.voice_rate || 1.0,
                        pitch: message.voice_pitch || 1.0,
                        volume: message.voice_volume || 1.0
                      }).finally(() => setIsSpeaking(false));
                    }
                  }}
                  className={`p-1 rounded-md transition-colors ${isSpeaking ? 'text-primary-600 bg-primary-50' : 'text-text-muted hover:bg-secondary-100'}`}
                  title={isSpeaking ? "Stop speaking" : "Listen to message"}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <Icon name={isSpeaking ? 'Square' : 'Volume2'} size={12} />
                </motion.button>
              )}

              <motion.button
                onClick={handleCopy}
                className={`p-1 rounded-md transition-colors ${isUser ? 'text-primary-100 hover:bg-white/10' : 'text-text-muted hover:bg-secondary-100'
                  }`}
                title="Copy message"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <Icon name={copied ? 'Check' : 'Copy'} size={12} />
              </motion.button>
            </div>
          </motion.div>
        </div>

        {/* User Avatar */}
        {isUser && <Avatar user={user} size="md" />}
      </div>
    </motion.div>
  );
};

export default MessageBubble;