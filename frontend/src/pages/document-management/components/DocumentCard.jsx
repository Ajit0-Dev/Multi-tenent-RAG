import React, { useState } from 'react';
import Icon from 'components/AppIcon';
import Image from 'components/AppImage';

const DocumentCard = ({
  document,
  viewMode,
  isBulkMode,
  isSelected,
  onSelect,
  onPreview,
  onDelete,
  onRename,
  onRetry,
  onUseInChat
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(document.name);

  const getStatusColor = (status) => {
    switch (status) {
      case 'processed':
        return 'text-success bg-success/10 border-success/20 shadow-glow shadow-success/5';
      case 'processing':
        return 'text-warning bg-warning/10 border-warning/20 animate-pulse';
      case 'failed':
        return 'text-error bg-error/10 border-error/20';
      default:
        return 'text-text-secondary bg-secondary-50 border-secondary-100';
    }
  };

  const getFileIcon = (type) => {
    switch (type) {
      case 'pdf':
        return 'FileText';
      case 'docx':
        return 'FileText';
      case 'txt':
        return 'FileText';
      case 'xlsx':
        return 'Sheet';
      case 'md':
        return 'FileCode';
      default:
        return 'File';
    }
  };

  const formatFileSize = (size) => {
    return size;
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleRename = () => {
    if (newName.trim() && newName !== document.name) {
      onRename(newName.trim());
    }
    setIsRenaming(false);
    setIsMenuOpen(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleRename();
    } else if (e.key === 'Escape') {
      setNewName(document.name);
      setIsRenaming(false);
    }
  };

  if (viewMode === 'list') {
    return (
      <div className={`bg-surface border border-border rounded-lg p-4 hover:shadow-elevation-2 transition-all duration-200 ${isSelected ? 'ring-2 ring-primary border-primary' : ''
        }`}>
        <div className="flex items-center space-x-4">
          {isBulkMode && (
            <input
              type="checkbox"
              checked={isSelected}
              onChange={onSelect}
              className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
            />
          )}

          <div className="flex-shrink-0">
            <div className="w-12 h-12 bg-secondary-100 rounded-lg flex items-center justify-center">
              <Icon name={getFileIcon(document.type)} size={24} className="text-text-secondary" />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            {isRenaming ? (
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onBlur={handleRename}
                onKeyDown={handleKeyPress}
                className="w-full px-2 py-1 text-sm font-medium text-text-primary bg-secondary-50 border border-border rounded focus:outline-none focus:ring-2 focus:ring-primary"
                autoFocus
              />
            ) : (
              <h3 className="text-sm font-medium text-text-primary truncate">{document.name}</h3>
            )}
            <div className="flex items-center space-x-4 mt-1">
              <span className="text-xs text-text-secondary">{formatFileSize(document.size)}</span>
              <span className="text-xs text-text-secondary">{formatDate(document.uploadDate)}</span>
              <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(document.status)}`}>
                {document.status}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {document.status === 'processed' && (
              <button
                onClick={onUseInChat}
                className="px-3 py-1 text-xs font-medium text-primary bg-primary-50 rounded-full hover:bg-primary-100 transition-colors duration-200"
              >
                Use in Chat
              </button>
            )}

            {document.status === 'failed' && (
              <button
                onClick={onRetry}
                className="px-3 py-1 text-xs font-medium text-warning bg-warning-50 rounded-full hover:bg-warning-100 transition-colors duration-200"
              >
                Retry
              </button>
            )}

            <div className="relative">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2 text-text-secondary hover:text-text-primary hover:bg-secondary-50 rounded-lg transition-colors duration-200"
              >
                <Icon name="MoreVertical" size={16} />
              </button>

              {isMenuOpen && (
                <div className="absolute right-0 top-full mt-1 w-48 bg-surface border border-border rounded-lg shadow-elevation-3 z-10">
                  <button
                    onClick={() => {
                      onPreview();
                      setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-text-primary hover:bg-secondary-50 transition-colors duration-200"
                  >
                    <Icon name="Eye" size={16} />
                    <span>Preview</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsRenaming(true);
                      setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-text-primary hover:bg-secondary-50 transition-colors duration-200"
                  >
                    <Icon name="Edit" size={16} />
                    <span>Rename</span>
                  </button>
                  <button
                    onClick={() => {
                      console.log('Download document:', document.id);
                      setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-text-primary hover:bg-secondary-50 transition-colors duration-200"
                  >
                    <Icon name="Download" size={16} />
                    <span>Download</span>
                  </button>
                  <hr className="my-1 border-border" />
                  <button
                    onClick={() => {
                      onDelete();
                      setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-error hover:bg-error-50 transition-colors duration-200"
                  >
                    <Icon name="Trash2" size={16} />
                    <span>Delete</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white border rounded-[2rem] overflow-hidden transition-all duration-500 hover:shadow-hover group ${isSelected ? 'ring-4 ring-primary/20 border-primary' : 'border-border'
      }`}>
      {isBulkMode && (
        <div className="absolute top-3 left-3 z-10">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={onSelect}
            className="w-4 h-4 text-primary border-border rounded focus:ring-primary bg-surface"
          />
        </div>
      )}

      <div className="relative group/thumb">
        <div className="w-full h-40 bg-surface-soft overflow-hidden p-3">
          <div className="w-full h-full rounded-2xl overflow-hidden bg-background border border-border/50 shadow-inner flex items-center justify-center relative">
            <Icon name={getFileIcon(document.type)} size={48} className="text-text-muted/30 group-hover/thumb:scale-110 transition-transform duration-700" />
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover/thumb:opacity-100 transition-opacity duration-500" />
          </div>
        </div>

        <div className="absolute top-5 right-5">
          <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-full border backdrop-blur-md ${getStatusColor(document.status)}`}>
            {document.status}
          </span>
        </div>

        {document.status === 'processing' && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <div className="flex items-center space-x-2 text-white">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span className="text-sm">Processing...</span>
            </div>
          </div>
        )}
      </div>

      <div className="p-6">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            {isRenaming ? (
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onBlur={handleRename}
                onKeyDown={handleKeyPress}
                className="flex-1 px-3 py-1 text-[15px] font-bold text-text-primary bg-background border border-border rounded-xl focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all"
                autoFocus
              />
            ) : (
              <h3 className="text-[17px] font-black text-text-primary truncate flex-1 tracking-tight" title={document.name}>
                {document.name}
              </h3>
            )}
          </div>

          <div className="relative ml-2">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-1 text-text-secondary hover:text-text-primary hover:bg-secondary-50 rounded transition-colors duration-200"
            >
              <Icon name="MoreVertical" size={16} />
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-surface border border-border rounded-lg shadow-elevation-3 z-20">
                <button
                  onClick={() => {
                    onPreview();
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-text-primary hover:bg-secondary-50 transition-colors duration-200"
                >
                  <Icon name="Eye" size={16} />
                  <span>Preview</span>
                </button>
                <button
                  onClick={() => {
                    setIsRenaming(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-text-primary hover:bg-secondary-50 transition-colors duration-200"
                >
                  <Icon name="Edit" size={16} />
                  <span>Rename</span>
                </button>
                <button
                  onClick={() => {
                    console.log('Download document:', document.id);
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-text-primary hover:bg-secondary-50 transition-colors duration-200"
                >
                  <Icon name="Download" size={16} />
                  <span>Download</span>
                </button>
                <hr className="my-1 border-border" />
                <button
                  onClick={() => {
                    onDelete();
                    setIsMenuOpen(false);
                  }}
                  className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-error hover:bg-error-50 transition-colors duration-200"
                >
                  <Icon name="Trash2" size={16} />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-text-muted mb-6">
          <div className="flex items-center space-x-2">
            <Icon name="Database" size={12} />
            <span>{formatFileSize(document.size)}</span>
          </div>
          <div className="flex items-center space-x-2">
            <Icon name="Calendar" size={12} />
            <span>{formatDate(document.uploadDate)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-5 border-t border-border/50">
          <div className="flex items-center space-x-3">
            {document.extractedText && (
              <div className="w-8 h-8 rounded-lg bg-success/10 flex items-center justify-center text-success" title="Text Extracted">
                <Icon name="Check" size={16} />
              </div>
            )}
            {document.pages && (
              <span className="text-[11px] font-black text-text-muted uppercase tracking-widest">
                {document.pages} Pages
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {document.status === 'processed' && (
              <button
                onClick={onUseInChat}
                className="px-5 py-2.5 text-[11px] font-black uppercase tracking-widest text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-all duration-300 shadow-premium active:scale-95 flex items-center space-x-2"
              >
                <span>Chat</span>
                <Icon name="MessageSquare" size={14} />
              </button>
            )}

            {document.status === 'failed' && (
              <button
                onClick={onRetry}
                className="px-4 py-2 text-[11px] font-black uppercase tracking-widest text-error bg-error/10 rounded-xl hover:bg-error/20 transition-all duration-300"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentCard;