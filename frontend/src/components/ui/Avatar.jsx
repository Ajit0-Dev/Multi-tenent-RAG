import React from 'react';

const Avatar = ({ user, size = 'md', showStatus = false }) => {
  const getInitials = () => {
    if (user?.full_name) {
      return user.full_name.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    if (user?.email) {
      return user.email.split('@')[0].slice(0, 2).toUpperCase();
    }
    return 'U';
  };

  const sizeClasses = {
    sm: 'w-6 h-6 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-10 h-10 text-base',
  };

  return (
    <div className={`relative ${sizeClasses[size]} bg-primary rounded-full flex items-center justify-center text-white font-semibold`}>
      {getInitials()}
      {showStatus && (
        <div className="absolute bottom-0 right-0 w-2 h-2 bg-green-500 rounded-full border border-white"></div>
      )}
    </div>
  );
};

export default Avatar;
