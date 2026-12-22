import React, { useState } from 'react';
import Icon from 'components/AppIcon';

const ConversationCard = ({
  conversation,
  onContinue,
  onDelete,
  searchQuery
}) => {
  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();

    // Check if it's today
    const isToday = date.toDateString() === now.toDateString();

    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (isToday) {
      return `Today at ${timeStr}`;
    }

    // Check if it's yesterday
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      return `Yesterday at ${timeStr}`;
    }

    return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${timeStr}`;
  };

  const highlightText = (text, query) => {
    if (!query || !text) return text;
    const regex = new RegExp(`(${query})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="bg-primary/20 text-primary px-1 rounded font-bold">
          {part}
        </mark>
      ) : part
    );
  };

  return (
    <div
      className="glass-card rounded-[2rem] p-7 group relative overflow-hidden border border-white/20 hover:border-primary/30 transition-all duration-500 hover:shadow-2xl hover:shadow-primary/5 active:scale-[0.99]"
    >
      <div className="flex items-start justify-between relative z-10">
        <div className="flex-1">
          <div className="flex items-center space-x-4 mb-5">
            <div className="w-12 h-12 bg-gradient-to-br from-primary/10 to-accent/5 text-primary rounded-2xl flex items-center justify-center group-hover:from-primary group-hover:to-primary-600 group-hover:text-white transition-all duration-500 shadow-inner">
              <Icon name="MessageSquare" size={24} />
            </div>
            <div className="flex flex-col">
              {conversation.project_name && (
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary mb-1">
                  {conversation.project_name}
                </span>
              )}
              <h3 className="text-xl font-bold text-text-primary group-hover:text-primary transition-colors line-clamp-1 leading-tight">
                {highlightText(conversation.title, searchQuery)}
              </h3>
              <div className="flex items-center gap-2 mt-2">
                {conversation.agent_name && (
                  <span className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold border border-blue-100 shadow-sm">
                    <Icon name="User" size={12} />
                    {conversation.agent_name}
                  </span>
                )}
                {conversation.session_active && (
                  <span className="flex items-center gap-1.5 px-2.5 py-1 bg-green-50 text-green-600 rounded-lg text-[10px] font-bold border border-green-100 animate-pulse shadow-sm">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                    LIVE SESSION
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-5 text-sm font-semibold text-text-secondary/70">
            <span className="flex items-center space-x-2 bg-surface-muted/50 px-3 py-1.5 rounded-full border border-slate-100">
              <Icon name="Layers" size={14} className="text-primary" />
              <span>{conversation.messageCount || 0} Messages</span>
            </span>
            <span className="flex items-center space-x-2">
              <Icon name="Clock" size={14} className="text-text-muted" />
              <span>{formatTimestamp(conversation.timestamp)}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-col space-y-3 opacity-0 group-hover:opacity-100 transition-all duration-500 translate-x-4 group-hover:translate-x-0">
          <button
            onClick={() => onContinue(conversation.id)}
            className="p-4 bg-primary text-white rounded-2xl shadow-glow hover:bg-primary-600 transition-all font-bold hover:scale-110 active:scale-90"
            title="Continue Chat"
          >
            <Icon name="ArrowRight" size={20} />
          </button>
          <button
            onClick={() => onDelete(conversation.id)}
            className="p-4 bg-white/80 hover:bg-white text-error rounded-2xl border border-error/10 hover:border-error/30 transition-all shadow-soft hover:scale-110 active:scale-90"
            title="Delete"
          >
            <Icon name="Trash2" size={20} />
          </button>
        </div>
      </div>

      {/* Background Glow */}
      <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors" />
    </div>
  );
};

export default ConversationCard;