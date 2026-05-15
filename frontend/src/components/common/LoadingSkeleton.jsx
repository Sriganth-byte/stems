import React from 'react';
import { twMerge } from 'tailwind-merge';

const LoadingSkeleton = ({ 
  className = '', 
  variant = 'card',
  count = 1 
}) => {
  const baseStyles = "animate-pulse rounded-lg bg-muted/80";

  if (variant === 'table') {
    return (
      <div className="overflow-hidden rounded-lg border border-border/80 bg-card shadow-sm">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border/60 px-5 py-4 last:border-b-0">
             <div className="h-10 w-10 animate-pulse rounded-lg bg-muted"></div>
             <div className="flex-1 space-y-2.5">
                <div className="h-4 w-1/4 animate-pulse rounded-full bg-muted"></div>
                <div className="h-3 w-1/2 animate-pulse rounded-full bg-muted/80"></div>
             </div>
             <div className="h-8 w-20 animate-pulse rounded-lg bg-muted"></div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'stat') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={twMerge(baseStyles, "h-32 border border-border/70 shadow-sm")}></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={twMerge(baseStyles, "h-24 border border-border/70 shadow-sm", className)}></div>
      ))}
    </div>
  );
};

export default LoadingSkeleton;
