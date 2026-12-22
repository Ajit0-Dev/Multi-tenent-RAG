import React from 'react';
import Skeleton, { SkeletonList } from 'components/ui/Skeleton';

/**
 * Document list skeleton loader for loading states
 */
const DocumentSkeleton = () => {
    return (
        <div className="space-y-4">
            {/* Header Skeleton */}
            <div className="flex items-center justify-between mb-6">
                <Skeleton className="w-48 h-8" variant="text" />
                <Skeleton className="w-32 h-10" variant="rectangular" />
            </div>

            {/* Document Grid Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="bg-surface p-4 rounded-xl border border-border">
                        <div className="flex items-start space-x-3">
                            <Skeleton className="w-12 h-12" variant="rectangular" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="w-full h-4" variant="text" />
                                <Skeleton className="w-2/3 h-3" variant="text" />
                                <div className="flex items-center space-x-2 mt-3">
                                    <Skeleton className="w-16 h-6" variant="rectangular" />
                                    <Skeleton className="w-16 h-6" variant="rectangular" />
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default DocumentSkeleton;
