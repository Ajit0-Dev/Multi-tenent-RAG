import React from 'react';
import { motion } from 'framer-motion';
import AIAvatar from 'components/ui/AIAvatar';

const TypingIndicator = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex justify-start mb-4"
    >
      <div className="flex items-start space-x-3">
        <AIAvatar isTyping={true} size="md" />

        <div className="bg-surface border border-border rounded-2xl rounded-tl-md px-4 py-3 shadow-elevation-1">
          <div className="flex items-center space-x-2">
            <div className="flex space-x-1">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-2 h-2 bg-primary rounded-full"
                  animate={{ y: [0, -8, 0] }}
                  transition={{
                    duration: 0.6,
                    repeat: Infinity,
                    delay: i * 0.15,
                    ease: "easeInOut"
                  }}
                />
              ))}
            </div>
            <span className="text-sm text-text-secondary">AI is thinking...</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default TypingIndicator;