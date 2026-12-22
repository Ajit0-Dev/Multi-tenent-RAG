import React from 'react';
import { motion } from 'framer-motion';

/**
 * Typing indicator component for chat interfaces
 * Shows animated dots when AI is typing
 */
const TypingIndicator = () => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center space-x-2 px-4 py-3 bg-surface rounded-2xl border border-border max-w-[100px]"
        >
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
        </motion.div>
    );
};

export default TypingIndicator;
