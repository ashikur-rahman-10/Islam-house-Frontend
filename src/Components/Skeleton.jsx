import React from "react";

// Lightweight placeholders shown while API data loads (they respect reduced-motion via CSS).
const Skeleton = ({ className = "" }) => <div className={`skeleton h-4 w-full ${className}`} />;

export const SkeletonTable = ({ rows = 6 }) => {
    return (
        <div className="bg-base-100 rounded-box shadow p-4 space-y-3" aria-busy="true" aria-label="Loading">
            <Skeleton className="h-6 w-1/3" />
            {Array.from({ length: rows }).map((_, i) => (
                <Skeleton key={i} className="h-5" />
            ))}
        </div>
    );
};

export const SkeletonCards = ({ count = 8 }) => {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3" aria-busy="true" aria-label="Loading">
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="bg-base-100 rounded-box p-3 space-y-2">
                    <Skeleton className="h-40" />
                    <Skeleton />
                    <Skeleton className="w-2/3" />
                </div>
            ))}
        </div>
    );
};

export default Skeleton;
