'use client';

import { RecentImport } from '@/lib/api';
import { formatRelativeTime, formatDuration, getStatusColor, truncateUrl } from '@/lib/utils';
import { Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react';

interface RecentImportsTableProps {
    imports: RecentImport[];
    loading?: boolean;
}

export default function RecentImportsTable({ imports, loading }: RecentImportsTableProps) {
    const getStatusIcon = (status: string) => {
        switch (status.toLowerCase()) {
            case 'completed':
                return <CheckCircle size={16} className="text-success-500" />;
            case 'processing':
            case 'pending':
                return <Loader2 size={16} className="text-warning-500 animate-spin" />;
            case 'failed':
                return <XCircle size={16} className="text-danger-500" />;
            default:
                return <Clock size={16} className="text-white/50" />;
        }
    };

    if (loading) {
        return (
            <div className="glass-card">
                <h3 className="text-lg font-semibold text-white mb-4">Recent Imports</h3>
                <div className="space-y-4">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex items-center gap-4">
                            <div className="skeleton w-8 h-8 rounded-full" />
                            <div className="flex-1 space-y-2">
                                <div className="skeleton h-4 w-3/4 rounded" />
                                <div className="skeleton h-3 w-1/2 rounded" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="glass-card">
            <h3 className="text-lg font-semibold text-white mb-4">Recent Imports</h3>

            {imports.length === 0 ? (
                <div className="text-center py-8 text-white/50">
                    <Clock size={48} className="mx-auto mb-3 opacity-50" />
                    <p>No recent imports</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {imports.map((item, index) => (
                        <div
                            key={item.batchId}
                            className="flex items-center gap-4 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors animate-fadeIn"
                            style={{ animationDelay: `${index * 0.1}s` }}
                        >
                            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                                {getStatusIcon(item.status)}
                            </div>

                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                    {item.batchId}
                                </p>
                                <p className="text-xs text-white/50">
                                    {formatRelativeTime(item.startedAt)}
                                </p>
                            </div>

                            <div className="text-right">
                                <div className="flex items-center gap-2 text-xs">
                                    <span className="text-success-500">+{item.totalNew}</span>
                                    <span className="text-white/30">|</span>
                                    <span className="text-primary-400">↻{item.totalUpdated}</span>
                                    {item.totalFailed > 0 && (
                                        <>
                                            <span className="text-white/30">|</span>
                                            <span className="text-danger-500">✗{item.totalFailed}</span>
                                        </>
                                    )}
                                </div>
                                {item.duration && (
                                    <p className="text-xs text-white/40 mt-1">
                                        {formatDuration(item.duration)}
                                    </p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
