'use client';

interface LoadingSpinnerProps {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

export default function LoadingSpinner({ size = 'md', className = '' }: LoadingSpinnerProps) {
    const sizeClasses = {
        sm: 'w-4 h-4 border-2',
        md: 'w-8 h-8 border-3',
        lg: 'w-12 h-12 border-4',
    };

    return (
        <div className={`flex items-center justify-center ${className}`}>
            <div
                className={`${sizeClasses[size]} border-primary-500/30 border-t-primary-500 rounded-full animate-spin`}
            />
        </div>
    );
}

export function PageLoader() {
    return (
        <div className="min-h-[400px] flex flex-col items-center justify-center">
            <LoadingSpinner size="lg" />
            <p className="mt-4 text-white/50 text-sm">Loading...</p>
        </div>
    );
}

export function SkeletonCard() {
    return (
        <div className="glass-card animate-pulse">
            <div className="skeleton h-4 w-1/3 rounded mb-4" />
            <div className="skeleton h-8 w-1/2 rounded mb-2" />
            <div className="skeleton h-3 w-1/4 rounded" />
        </div>
    );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
    return (
        <div className="glass rounded-xl overflow-hidden">
            <div className="bg-white/5 p-4">
                <div className="skeleton h-4 w-1/4 rounded" />
            </div>
            <div className="p-4 space-y-4">
                {[...Array(rows)].map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                        <div className="skeleton h-10 w-10 rounded-lg" />
                        <div className="flex-1 space-y-2">
                            <div className="skeleton h-4 w-3/4 rounded" />
                            <div className="skeleton h-3 w-1/2 rounded" />
                        </div>
                        <div className="skeleton h-6 w-20 rounded-full" />
                    </div>
                ))}
            </div>
        </div>
    );
}
