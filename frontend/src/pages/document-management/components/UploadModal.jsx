import React, { useState, useRef } from 'react';
import Icon from 'components/AppIcon';

const UploadModal = ({ onClose, onUpload, projects = [], initialProjectId = null }) => {
  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectId || (projects.length > 0 ? projects[0].id : null));
  const fileInputRef = useRef(null);

  const supportedTypes = [
    { type: 'pdf', label: 'PDF', icon: 'FileText' },
    { type: 'docx', label: 'Word', icon: 'FileText' },
    { type: 'txt', label: 'Text', icon: 'FileText' },
    { type: 'xlsx', label: 'Excel', icon: 'Sheet' },
    { type: 'md', label: 'Markdown', icon: 'FileCode' }
  ];

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files);
    }
  };

  const handleFiles = (fileList) => {
    const newFiles = Array.from(fileList).map((file, index) => ({
      id: Date.now() + index,
      file,
      name: file.name,
      size: formatFileSize(file.size),
      type: getFileType(file.name),
      status: 'pending'
    }));

    setFiles(prev => [...prev, ...newFiles]);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileType = (filename) => {
    const extension = filename.split('.').pop().toLowerCase();
    return extension;
  };

  const getFileIcon = (type) => {
    switch (type) {
      case 'pdf':
        return 'FileText';
      case 'docx': case 'doc':
        return 'FileText';
      case 'txt':
        return 'FileText';
      case 'xlsx': case 'xls':
        return 'Sheet';
      case 'md':
        return 'FileCode';
      default:
        return 'File';
    }
  };

  const removeFile = (fileId) => {
    setFiles(prev => prev.filter(file => file.id !== fileId));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;

    setUploading(true);

    // Simulate upload progress
    for (const file of files) {
      setUploadProgress(prev => ({ ...prev, [file.id]: 0 }));

      // Simulate upload progress
      for (let progress = 0; progress <= 100; progress += 10) {
        await new Promise(resolve => setTimeout(resolve, 100));
        setUploadProgress(prev => ({ ...prev, [file.id]: progress }));
      }

      setFiles(prev =>
        prev.map(f =>
          f.id === file.id ? { ...f, status: 'completed' } : f
        )
      );
    }

    setTimeout(() => {
      onUpload(files, selectedProjectId);
      setUploading(false);
    }, 500);
  };

  const isValidFileType = (type) => {
    return supportedTypes.some(supported => supported.type === type);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose}></div>

      <div className="relative w-full h-full flex items-center justify-center p-4">
        <div className="bg-surface rounded-lg shadow-elevation-5 w-full max-w-2xl max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-8 border-b border-border/50">
            <div>
              <h2 className="text-2xl font-black text-text-primary tracking-tight">Add Documents</h2>
              <p className="text-[15px] font-medium text-text-secondary mt-1">
                Upload files to start your RAG-powered analysis
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-surface-soft border border-border flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-muted transition-all duration-300"
            >
              <Icon name="X" size={20} />
            </button>
          </div>

          <div className="px-8 pt-6">
            <label className="block text-[11px] font-black text-text-muted uppercase tracking-[0.2em] mb-3">Target Project Workspace</label>
            <div className="relative">
              <select
                value={selectedProjectId || ''}
                onChange={(e) => setSelectedProjectId(parseInt(e.target.value))}
                className="w-full bg-white border border-border rounded-2xl px-5 py-4 text-[15px] font-bold text-text-primary focus:outline-none focus:ring-4 focus:ring-primary/5 transition-all appearance-none cursor-pointer"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted">
                <Icon name="ChevronDown" size={18} />
              </div>
            </div>
          </div>

          {/* Upload Area */}
          <div className="p-8">
            <div
              className={`relative border-2 border-dashed rounded-[2rem] p-12 text-center transition-all duration-700 group/drop ${dragActive
                ? 'border-primary bg-primary/5 shadow-glow shadow-primary/10 scale-[0.99]'
                : 'border-border hover:border-text-muted/50 hover:bg-surface-soft'
                }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleChange}
                accept=".pdf,.doc,.docx,.txt,.xlsx,.xls,.md"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />

              <div className="space-y-6 relative z-0">
                <div className="w-20 h-20 mx-auto bg-slate-900 rounded-[1.75rem] flex items-center justify-center shadow-premium group-hover/drop:scale-110 transition-transform duration-700 ease-out">
                  <Icon name="Upload" size={32} className="text-white" />
                </div>

                <div>
                  <h3 className="text-xl font-black text-text-primary mb-2 tracking-tight">
                    Drop files here or click to browse
                  </h3>
                  <p className="text-[15px] font-medium text-text-secondary max-w-xs mx-auto">
                    Securely upload PDF, Office, and text files for intelligent processing
                  </p>
                </div>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-8 py-3 bg-white border border-border rounded-xl text-sm font-bold text-text-primary shadow-soft hover:shadow-premium transition-all duration-300 pointer-events-none"
                >
                  Browse Files
                </button>
              </div>
            </div>
          </div>
          {/* Supported File Types */}
          <div className="mt-6">
            <h4 className="text-sm font-medium text-text-primary mb-3">Supported file types:</h4>
            <div className="flex flex-wrap gap-2">
              {supportedTypes.map((type) => (
                <div
                  key={type.type}
                  className="flex items-center space-x-2 px-3 py-1 bg-secondary-50 rounded-full text-sm text-text-secondary"
                >
                  <Icon name={type.icon} size={14} />
                  <span>{type.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* File List */}
          {files.length > 0 && (
            <div className="flex-1 overflow-hidden border-t border-border">
              <div className="p-6">
                <h3 className="text-lg font-medium text-text-primary mb-4">
                  Selected Files ({files.length})
                </h3>

                <div className="space-y-4 max-h-72 overflow-y-auto pr-2 custom-scrollbar">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="group relative flex items-center gap-4 p-4 bg-white border border-border/50 rounded-2xl hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
                    >
                      <div className={`w-14 h-14 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${isValidFileType(file.type) ? 'bg-primary/10' : 'bg-error/10'}`}>
                        <Icon
                          name={getFileIcon(file.type)}
                          size={28}
                          className={isValidFileType(file.type) ? 'text-primary' : 'text-error'}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-[15px] font-bold text-text-primary truncate pr-4">
                            {file.name}
                          </p>
                          <span className="text-[11px] font-black text-text-muted uppercase tracking-widest">{file.size}</span>
                        </div>

                        {uploading && uploadProgress[file.id] !== undefined ? (
                          <div className="mt-2 text-primary">
                            <div className="w-full bg-secondary-100 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="bg-primary h-full rounded-full transition-all duration-300 ease-out"
                                style={{ width: `${uploadProgress[file.id]}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[10px] font-bold uppercase tracking-tighter">Uploading...</span>
                              <span className="text-[10px] font-black">{uploadProgress[file.id]}%</span>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 mt-1">
                            <div className={`w-2 h-2 rounded-full ${isValidFileType(file.type) ? 'bg-success' : 'bg-error'}`} />
                            <span className="text-[11px] font-bold text-text-secondary uppercase tracking-tight">
                              {isValidFileType(file.type) ? 'Ready to process' : 'Unsupported format'}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {file.status === 'completed' ? (
                          <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center text-success">
                            <Icon name="Check" size={16} />
                          </div>
                        ) : !uploading && (
                          <button
                            onClick={() => removeFile(file.id)}
                            className="w-8 h-8 rounded-full bg-surface-soft text-text-muted hover:bg-error/10 hover:text-error transition-all duration-300 flex items-center justify-center"
                          >
                            <Icon name="X" size={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between p-8 border-t border-border/50 bg-surface-soft/30 rounded-b-[2.5rem]">
            <div className="flex items-center space-x-2">
              {files.length > 0 && (
                <div className="flex items-center space-x-2 text-[11px] font-black uppercase tracking-widest text-text-muted">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span>{files.length} Item{files.length !== 1 ? 's' : ''} Prepared</span>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={onClose}
                className="px-6 py-3 text-[13px] font-bold text-text-secondary hover:text-text-primary transition-all duration-300"
              >
                Discard
              </button>
              <button
                onClick={handleUpload}
                disabled={files.length === 0 || uploading}
                className="px-8 py-3 bg-slate-900 text-white rounded-2xl text-[13px] font-black uppercase tracking-[0.2em] hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-500 shadow-premium active:scale-[0.98] flex items-center space-x-3"
              >
                {uploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Icon name="Check" size={18} />
                    <span>Confirm Upload</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadModal;