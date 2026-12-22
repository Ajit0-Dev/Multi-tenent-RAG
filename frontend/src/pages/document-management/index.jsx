import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Header from 'components/ui/Header';
import Sidebar from 'components/ui/Sidebar';
import ProjectSelector from 'components/ui/ProjectSelector';
import Icon from 'components/AppIcon';
import { apiService } from 'services/apiService';
import { motion, AnimatePresence } from 'framer-motion';

import DocumentCard from './components/DocumentCard';
import DocumentPreview from './components/DocumentPreview';
import UploadModal from './components/UploadModal';
import BulkActionBar from './components/BulkActionBar';
import ProjectFolderCard from './components/ProjectFolderCard';
import APIIntegration from './components/APIIntegration';

const DocumentManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [viewType, setViewType] = useState('folders'); // 'folders' or 'documents'
  const [activeTab, setActiveTab] = useState('documents'); // 'documents' or 'api'
  const [projectId, setProjectId] = useState(location.state?.projectId || null);
  const [documents, setDocuments] = useState([]);
  const [filteredDocuments, setFilteredDocuments] = useState([]);
  const [selectedDocuments, setSelectedDocuments] = useState([]);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewDocument, setPreviewDocument] = useState(null);
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [activeFilters, setActiveFilters] = useState([]);
  const [sortBy, setSortBy] = useState('date');
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [isCreatingProject, setIsCreatingProject] = useState(false);

  useEffect(() => {
    loadProjects();
    if (location.state?.projectId) {
      handleFolderClick(location.state.projectId);
    }
  }, [location.state]);

  const loadProjects = async () => {
    try {
      const projData = await apiService.getProjects();
      setProjects(projData);
    } catch (error) {
      console.error('Failed to load projects:', error);
    }
  };

  const loadDocuments = async (pid) => {
    try {
      const data = await apiService.getDocuments(pid);
      setDocuments(data);
      setFilteredDocuments(data);
    } catch (error) {
      console.error('Failed to load documents:', error);
    }
  };

  const handleFolderClick = async (pid) => {
    const proj = projects.find(p => p.id === pid) || (await apiService.getProjects()).find(p => p.id === pid);
    if (proj) {
      setSelectedProject(proj);
      setProjectId(pid);
      setViewType('documents');
      loadDocuments(pid);
    }
  };

  const handleBackToFolders = () => {
    setViewType('folders');
    setProjectId(null);
    setSelectedProject(null);
    setDocuments([]);
  };

  useEffect(() => {
    let filtered = [...documents];
    if (searchQuery) {
      filtered = filtered.filter(doc =>
        doc.filename.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    // ... sorting logic
    setFilteredDocuments(filtered);
  }, [documents, searchQuery, sortBy]);

  const handleDocumentDelete = async (documentId) => {
    if (window.confirm('Delete this document?')) {
      try {
        await apiService.deleteDocument(projectId, documentId);
        setDocuments(prev => prev.filter(d => d.id !== documentId));
        loadProjects(); // Update doc count on folders
      } catch (e) { alert('Failed to delete'); }
    }
  };

  const handleDocumentRename = async (documentId, newName) => {
    try {
      await apiService.renameDocument(projectId, documentId, newName);
      setDocuments(prev => prev.map(d => d.id === documentId ? { ...d, filename: newName } : d));
      loadProjects(); // Update names in folders if cached
    } catch (e) {
      alert('Failed to rename document');
    }
  };

  const handleProjectDelete = async (pid) => {
    if (window.confirm('Are you sure? This will delete the project and all its documents.')) {
      try {
        await apiService.deleteProject(pid);
        setProjects(prev => prev.filter(p => p.id !== pid));
      } catch (e) { alert('Failed to delete project'); }
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setIsCreatingProject(true);
    try {
      const newProj = await apiService.createProject(newProjectName, newProjectDesc);
      setProjects(prev => [...prev, newProj]);
      setIsNewProjectModalOpen(false);
      setNewProjectName('');
      setNewProjectDesc('');
      handleFolderClick(newProj.id);
    } catch (error) { alert('Failed to create project'); }
    finally { setIsCreatingProject(false); }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Header />
      <Sidebar />

      <main className="ml-[260px] pt-16 min-h-screen">
        <div className="max-w-[1200px] mx-auto px-8 py-10">
          {/* Breadcrumbs / Header */}
          <div className="mb-10 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={handleBackToFolders}
                className="group flex items-center gap-3 transition-all duration-300"
              >
                {viewType === 'documents' ? (
                  <div className="w-9 h-9 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:text-[#3B82F6] hover:border-[#93C5FD] transition-all duration-250">
                    <Icon name="ArrowLeft" size={18} />
                  </div>
                ) : (
                  <div className="w-10 h-10 bg-[#3B82F6] rounded-xl flex items-center justify-center shadow-sm">
                    <Icon name="Folder" size={20} className="text-white" />
                  </div>
                )}
                <span className={`text-2xl font-bold tracking-tight ${viewType === 'folders' ? 'text-[#0F172A]' : 'text-[#64748B] group-hover:text-[#0F172A]'}`}>
                  Projects
                </span>
              </button>

              {viewType === 'documents' && (
                <>
                  <Icon name="ChevronRight" size={20} className="text-[#CBD5E1]" />
                  <span className="text-2xl font-bold text-[#3B82F6] tracking-tight">
                    {selectedProject?.name}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3">
              {viewType === 'folders' ? (
                <button
                  onClick={() => setIsNewProjectModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-xl transition-all duration-250 shadow-sm"
                  style={{ boxShadow: '0 6px 18px rgba(59, 130, 246, 0.25)' }}
                >
                  <Icon name="Plus" size={18} />
                  <span>Create Project</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsUploadModalOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-xl transition-all duration-250 shadow-sm"
                  style={{ boxShadow: '0 6px 18px rgba(59, 130, 246, 0.25)' }}
                >
                  <Icon name="Upload" size={18} />
                  <span>Upload Document</span>
                </button>
              )}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {viewType === 'folders' ? (
              <motion.div
                key="folders"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"
              >
                {projects.map(proj => (
                  <ProjectFolderCard
                    key={proj.id}
                    project={proj}
                    onClick={() => { handleFolderClick(proj.id); setActiveTab('documents'); }}
                    onDelete={handleProjectDelete}
                  />
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="documents-view"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                {/* Tab Switcher */}
                <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-2xl w-fit mb-8 border border-[#E2E8F0]">
                  <button
                    onClick={() => setActiveTab('documents')}
                    className={`px-6 py-2 text-xs font-black uppercase tracking-widest rounded-xl transition-all duration-300 ${activeTab === 'documents' ? 'bg-white text-[#3B82F6] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'}`}
                  >
                    Documents
                  </button>
                  <button
                    onClick={() => setActiveTab('api')}
                    className={`px-6 py-2 text-xs font-black uppercase tracking-widest rounded-xl transition-all duration-300 ${activeTab === 'api' ? 'bg-white text-[#3B82F6] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'}`}
                  >
                    API Integration
                  </button>
                </div>

                {activeTab === 'documents' ? (
                  <>
                    <div className="flex items-center justify-between mb-8 pb-5 border-b border-[#E2E8F0]">
                      <div className="relative flex-1 max-w-md">
                        <Icon name="Search" size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                        <input
                          type="text"
                          placeholder="Search documents..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-11 pr-4 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#93C5FD] transition-all duration-250"
                        />
                      </div>

                      <div className="flex items-center gap-3 ml-4">
                        <div className="bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0] flex">
                          <button
                            onClick={() => setViewMode('grid')}
                            className={`p-2 rounded-lg transition-all duration-200 ${viewMode === 'grid' ? 'bg-white shadow-sm text-[#3B82F6]' : 'text-[#94A3B8] hover:text-[#0F172A]'}`}
                          >
                            <Icon name="Grid" size={16} />
                          </button>
                          <button
                            onClick={() => setViewMode('list')}
                            className={`p-2 rounded-lg transition-all duration-200 ${viewMode === 'list' ? 'bg-white shadow-sm text-[#3B82F6]' : 'text-[#94A3B8] hover:text-[#0F172A]'}`}
                          >
                            <Icon name="List" size={16} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {filteredDocuments.length > 0 ? (
                      <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5' : 'space-y-3'}>
                        {filteredDocuments.map(doc => (
                          <DocumentCard
                            key={doc.id}
                            document={{
                              ...doc,
                              name: doc.filename,
                              size: (doc.file_size / 1024).toFixed(1) + ' KB',
                              type: doc.filename.split('.').pop(),
                              uploadDate: new Date(doc.uploaded_at)
                            }}
                            viewMode={viewMode}
                            onDelete={() => handleDocumentDelete(doc.id)}
                            onRename={(newName) => handleDocumentRename(doc.id, newName)}
                            onUseInChat={() => navigate('/chat-interface', { state: { projectId: doc.project_id } })}
                            onPreview={() => {
                              setPreviewDocument({
                                ...doc,
                                name: doc.filename,
                                size: (doc.file_size / 1024).toFixed(1) + ' KB',
                                uploadDate: new Date(doc.uploaded_at),
                                type: doc.filename.split('.').pop(),
                                content: doc.extracted_text,
                                extractedText: !!doc.extracted_text,
                                status: doc.status || 'processing',
                                project_id: doc.project_id
                              }); setIsPreviewOpen(true);
                            }}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="w-16 h-16 bg-[#EFF6FF] rounded-2xl flex items-center justify-center mb-5">
                          <Icon name="FileText" size={28} className="text-[#3B82F6]" />
                        </div>
                        <h3 className="text-lg font-bold text-[#0F172A] mb-2">No documents found</h3>
                        <p className="text-sm text-[#64748B] mb-6 max-w-xs">Upload your first document to start analyzing with AI.</p>
                        <button
                          onClick={() => setIsUploadModalOpen(true)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-xl transition-all duration-250"
                          style={{ boxShadow: '0 6px 18px rgba(59, 130, 246, 0.25)' }}
                        >
                          Upload Now
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <APIIntegration projectId={projectId} />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Modals */}
        {isNewProjectModalOpen && (
          <div className="fixed inset-0 bg-[#0F172A]/30 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white border border-[#E2E8F0] rounded-2xl p-7 max-w-md w-full" style={{ boxShadow: '0 20px 40px rgba(15, 23, 42, 0.12)' }}>
              <h2 className="text-xl font-bold text-[#0F172A] mb-5">New Project</h2>
              <form onSubmit={handleCreateProject} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-[#475569] mb-2">Project Name</label>
                  <input
                    type="text" required value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#93C5FD] outline-none transition-all"
                    placeholder="e.g. Legal Analysis"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#475569] mb-2">Description</label>
                  <textarea
                    value={newProjectDesc} onChange={(e) => setNewProjectDesc(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-sm focus:ring-2 focus:ring-[#3B82F6]/20 focus:border-[#93C5FD] outline-none h-20 resize-none transition-all"
                    placeholder="Brief description..."
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setIsNewProjectModalOpen(false)} className="flex-1 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F8FAFC] rounded-xl transition-colors border border-[#E2E8F0]">Cancel</button>
                  <button type="submit" disabled={isCreatingProject} className="flex-1 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold rounded-xl transition-colors" style={{ boxShadow: '0 6px 18px rgba(59, 130, 246, 0.25)' }}>{isCreatingProject ? 'Creating...' : 'Create'}</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isUploadModalOpen && (
          <UploadModal
            onClose={() => setIsUploadModalOpen(false)}
            projects={projects}
            initialProjectId={projectId}
            onUpload={async (files, selectedPid) => {
              setIsUploadModalOpen(false);
              const targetProjectId = selectedPid || projectId;

              for (const fileData of files) {
                try {
                  await apiService.uploadFile(fileData.file, targetProjectId);
                } catch (error) {
                  console.error("Upload failed", error);
                  alert(`Failed to upload ${fileData.name}`);
                }
              }

              // If we are currently viewing the project that was uploaded to, refresh its documents
              if (projectId === targetProjectId) {
                loadDocuments(targetProjectId);
              }
              // Always refresh projects list to update document counts in the folder view
              loadProjects();
            }}
          />
        )}

        {isPreviewOpen && previewDocument && (
          <DocumentPreview
            document={previewDocument}
            onClose={() => setIsPreviewOpen(false)}
            onUseInChat={() => {
              setIsPreviewOpen(false);
              navigate('/chat-interface', { state: { projectId: previewDocument.project_id } });
            }}
          />
        )}
      </main>
    </div>
  );
};

export default DocumentManagement;