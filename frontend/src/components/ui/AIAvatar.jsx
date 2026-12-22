import React from 'react';
import Icon from 'components/AppIcon';

const AIAvatar = ({ size = 'md', isTyping = false }) => {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-10 h-10',
  };

  const iconSize = size === 'sm' ? 16 : size === 'md' ? 20 : 24;

  return (
    <div className={`relative ${sizeClasses[size]} bg-accent rounded-full flex items-center justify-center`}>
      <Icon name="Bot" size={iconSize} color="white" />
      {isTyping && (
        <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-primary rounded-full animate-pulse"></div>
      )}
    </div>
  );
};

export default AIAvatar;
