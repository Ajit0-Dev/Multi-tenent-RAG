import React from 'react';
import { motion } from 'framer-motion';
import Icon from 'components/AppIcon';

const ProjectFolderCard = ({ project, onClick, onDelete }) => {
    return (
        <motion.div
            whileHover={{ y: -8 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="premium-folder rounded-3xl p-6 group cursor-pointer"
            onClick={() => onClick(project)}
        >
            {/* Folder Tab Effect */}
            <div className="absolute top-0 right-0 w-24 h-6 bg-primary/10 rounded-bl-2xl -mr-1" />

            <div className="relative z-10">
                <div className="flex items-start justify-between mb-8">
                    <div className="w-20 h-20 bg-gradient-to-br from-primary to-indigo-600 rounded-[1.75rem] flex items-center justify-center shadow-premium group-hover:scale-110 transition-transform duration-700 ease-out">
                        <Icon name="Folder" size={36} className="text-white drop-shadow-md" />
                    </div>

                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(project.id);
                        }}
                        className="p-2 text-text-muted hover:text-error hover:bg-error/10 rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300"
                        title="Delete Project"
                    >
                        <Icon name="Trash2" size={18} />
                    </button>
                </div>

                <h3 className="text-2xl font-black text-text-primary mb-3 line-clamp-1 group-hover:text-primary transition-colors tracking-tight leading-tight">
                    {project.name}
                </h3>

                <p className="text-[15px] font-medium text-text-secondary mb-8 line-clamp-2 leading-relaxed min-h-[44px]">
                    {project.description || 'Seamless RAG workspace for strategic document analysis and insight extraction.'}
                </p>

                <div className="flex items-center justify-between border-t border-border/50 pt-5">
                    <div className="flex items-center space-x-3">
                        <div className="flex -space-x-2">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="w-7 h-7 rounded-full bg-surface-muted border-2 border-white flex items-center justify-center text-[10px] font-black text-text-muted">
                                    {String.fromCharCode(64 + i)}
                                </div>
                            ))}
                        </div>
                        <span className="text-[11px] font-black text-text-muted uppercase tracking-widest">
                            {project.document_count || 0} Assets
                        </span>
                    </div>

                    <div className="flex items-center text-primary font-black text-[11px] uppercase tracking-[0.2em] group-hover:translate-x-1 transition-transform">
                        <span>Enter</span>
                        <Icon name="ArrowRight" size={14} className="ml-2" />
                    </div>
                </div>
            </div>

            {/* Subtle Shimmer Effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-shimmer" />
        </motion.div>
    );
};

export default ProjectFolderCard;
