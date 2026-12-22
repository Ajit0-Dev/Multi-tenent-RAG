import React from 'react';
import Skeleton, { SkeletonCard } from 'components/ui/Skeleton';

/**
 * Dashboard skeleton loader for loading states
 */
const DashboardSkeleton = () => {
    return (
        <div className="space-y-6">
            {/* Stats Grid Skeleton */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
            </div>

            {/* Recent Activity Skeleton */}
            <div className="bg-surface p-6 rounded-xl border border-border">
                <Skeleton className="w-48 h-6 mb-4" variant="text" />
                <div className="space-y-3">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="flex items-center space-x-3">
                            <Skeleton className="w-10 h-10" variant="circular" />
                            <div className="flex-1 space-y-2">
                                <Skeleton className="w-3/4 h-4" variant="text" />
                                <Skeleton className="w-1/2 h-3" variant="text" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Charts Skeleton */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-surface p-6 rounded-xl border border-border">
                    <Skeleton className="w-32 h-6 mb-4" variant="text" />
                    <Skeleton className="w-full h-64" variant="rectangular" />
                </div>
                <div className="bg-surface p-6 rounded-xl border border-border">
                    <Skeleton className="w-32 h-6 mb-4" variant="text" />
                    <Skeleton className="w-full h-64" variant="rectangular" />
                </div>
            </div>
        </div>
    );
};

export default DashboardSkeleton;
