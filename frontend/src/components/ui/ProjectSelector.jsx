import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from 'components/AppIcon';

const ProjectSelector = ({ projects, selectedProject, onSelectProject, className = '' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const dropdownRef = useRef(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredProjects = projects.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleSelect = (project) => {
        onSelectProject(project);
        setIsOpen(false);
        setSearchQuery('');
    };

    return (
        <div className={`relative ${className}`} ref={dropdownRef}>
            {/* Trigger Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center justify-between w-full px-4 py-2.5 bg-surface border border-border rounded-xl text-text-primary hover:border-primary/50 transition-all duration-200 shadow-sm hover:shadow-md group"
            >
                <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-sm">
                        <Icon name="Folder" size={16} className="text-white" />
                    </div>
                    <div className="text-left">
                        <p className="text-sm font-semibold">{selectedProject?.name || 'Select Project'}</p>
                        <p className="text-xs text-text-secondary">
                            {selectedProject?.id === 0 ? 'General AI' : 'Project Context'}
                        </p>
                    </div>
                </div>
                <Icon
                    name={isOpen ? "ChevronUp" : "ChevronDown"}
                    size={18}
                    className="text-text-secondary group-hover:text-primary transition-colors"
                />
            </button>

            {/* Dropdown Menu */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="absolute z-50 mt-2 w-full bg-surface border border-border rounded-xl shadow-elevation-5 overflow-hidden"
                    >
                        {/* Search Input */}
                        <div className="p-3 border-b border-border">
                            <div className="relative">
                                <Icon name="Search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search projects..."
                                    className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-lg text-sm text-text-primary placeholder-text-secondary focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                                    autoFocus
                                />
                            </div>
                        </div>

                        {/* Project List */}
                        <div className="max-h-64 overflow-y-auto p-2">
                            {filteredProjects.length > 0 ? (
                                filteredProjects.map((project) => (
                                    <motion.button
                                        key={project.id}
                                        onClick={() => handleSelect(project)}
                                        whileHover={{ x: 4 }}
                                        className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-left transition-all duration-150 ${selectedProject?.id === project.id
                                                ? 'bg-primary/10 text-primary border border-primary/20'
                                                : 'text-text-primary hover:bg-secondary-50'
                                            }`}
                                    >
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${selectedProject?.id === project.id
                                                ? 'bg-primary text-white'
                                                : 'bg-secondary-100 text-text-secondary'
                                            }`}>
                                            <Icon name="Folder" size={16} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate">{project.name}</p>
                                            {project.description && (
                                                <p className="text-xs text-text-secondary truncate">{project.description}</p>
                                            )}
                                        </div>
                                        {selectedProject?.id === project.id && (
                                            <Icon name="Check" size={16} className="text-primary flex-shrink-0" />
                                        )}
                                    </motion.button>
                                ))
                            ) : (
                                <div className="py-8 text-center">
                                    <Icon name="Search" size={32} className="mx-auto text-text-secondary mb-2" />
                                    <p className="text-sm text-text-secondary">No projects found</p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ProjectSelector;
