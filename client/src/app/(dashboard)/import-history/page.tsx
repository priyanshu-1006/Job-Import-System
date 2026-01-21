'use client';

import { useEffect, useState } from 'react';
import { History, ExternalLink, AlertTriangle, CheckCircle, Loader2, Clock } from 'lucide-react';
import { importLogsApi, ImportLog } from '@/lib/api';
import { formatDate, formatDuration, getStatusColor, truncateUrl } from '@/lib/utils';
import Pagination from '@/components/ui/Pagination';
import { SkeletonTable } from '@/components/ui/LoadingSpinner';

export default function ImportHistoryPage() {
    const [logs, setLogs] = useState<ImportLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        pages: 0,
    });
    const [selectedLog, setSelectedLog] = useState<ImportLog | null>(null);

    const fetchLogs = async (page = 1) => {
        try {
            setLoading(true);
            const response = await importLogsApi.getAll({ page, limit: 10 });

            if (response.data.success && response.data.data) {
                setLogs(response.data.data.logs);
                if (response.data.pagination) {
                    setPagination(response.data.pagination);
                }
            }
        } catch (err) {
            console.error('Failed to fetch import logs:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const getStatusIcon = (status: string) => {
        switch (status.toLowerCase()) {
            case 'completed':
                return <CheckCircle size={16} className="text-success-500" />;
            case 'processing':
            case 'pending':
                return <Loader2 size={16} className="text-warning-500 animate-spin" />;
            case 'failed':
                return <AlertTriangle size={16} className="text-danger-500" />;
            default:
                return <Clock size={16} className="text-white/50" />;
        }
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                        <History size={32} className="text-primary-400" />
                        Import History
                    </h1>
                    <p className="text-white/60">
                        Track all job import operations and their results
                    </p>
                </div>
            </div>

            {/* Table */}
            {loading ? (
                <SkeletonTable rows={10} />
            ) : (
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Feed URL</th>
                                <th className="text-center">Total</th>
                                <th className="text-center">New</th>
                                <th className="text-center">Updated</th>
                                <th className="text-center">Failed</th>
                                <th>Status</th>
                                <th>Duration</th>
                                <th>Started</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="text-center py-12 text-white/50">
                                        <History size={48} className="mx-auto mb-3 opacity-50" />
                                        <p>No import logs found</p>
                                    </td>
                                </tr>
                            ) : (
                                logs.map((log, index) => (
                                    <tr
                                        key={log._id}
                                        className="animate-fadeIn cursor-pointer"
                                        style={{ animationDelay: `${index * 0.05}s` }}
                                        onClick={() => setSelectedLog(log)}
                                    >
                                        <td>
                                            <div className="flex items-center gap-2">
                                                <span className="truncate max-w-[300px]" title={log.sourceUrl}>
                                                    {truncateUrl(log.sourceUrl)}
                                                </span>
                                                <a
                                                    href={log.sourceUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-primary-400 hover:text-primary-300"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <ExternalLink size={14} />
                                                </a>
                                            </div>
                                        </td>
                                        <td className="text-center font-medium">{log.totalFetched}</td>
                                        <td className="text-center">
                                            <span className="text-success-500 font-medium">+{log.newJobs}</span>
                                        </td>
                                        <td className="text-center">
                                            <span className="text-primary-400 font-medium">{log.updatedJobs}</span>
                                        </td>
                                        <td className="text-center">
                                            {log.failedJobs > 0 ? (
                                                <span className="text-danger-500 font-medium">{log.failedJobs}</span>
                                            ) : (
                                                <span className="text-white/40">0</span>
                                            )}
                                        </td>
                                        <td>
                                            <div className="flex items-center gap-2">
                                                {getStatusIcon(log.status)}
                                                <span className={`badge ${getStatusColor(log.status)}`}>
                                                    {log.status}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="text-white/70">{formatDuration(log.duration)}</td>
                                        <td className="text-white/70 text-sm">{formatDate(log.startedAt)}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination */}
            {!loading && pagination.pages > 1 && (
                <Pagination
                    currentPage={pagination.page}
                    totalPages={pagination.pages}
                    onPageChange={(page) => fetchLogs(page)}
                />
            )}

            {/* Detail Modal */}
            {selectedLog && (
                <div
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
                    onClick={() => setSelectedLog(null)}
                >
                    <div
                        className="glass-card max-w-lg w-full mx-4 animate-fadeIn"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-lg font-semibold text-white mb-4">Import Details</h3>

                        <div className="space-y-4">
                            <div>
                                <p className="text-xs text-white/50 mb-1">Batch ID</p>
                                <p className="text-sm text-white font-mono">{selectedLog.batchId}</p>
                            </div>

                            <div>
                                <p className="text-xs text-white/50 mb-1">Feed URL</p>
                                <p className="text-sm text-white break-all">{selectedLog.sourceUrl}</p>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div className="text-center p-3 rounded-xl bg-success-500/10 border border-success-500/20">
                                    <p className="text-2xl font-bold text-success-500">{selectedLog.newJobs}</p>
                                    <p className="text-xs text-white/60">New</p>
                                </div>
                                <div className="text-center p-3 rounded-xl bg-primary-500/10 border border-primary-500/20">
                                    <p className="text-2xl font-bold text-primary-400">{selectedLog.updatedJobs}</p>
                                    <p className="text-xs text-white/60">Updated</p>
                                </div>
                                <div className="text-center p-3 rounded-xl bg-danger-500/10 border border-danger-500/20">
                                    <p className="text-2xl font-bold text-danger-500">{selectedLog.failedJobs}</p>
                                    <p className="text-xs text-white/60">Failed</p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between text-sm">
                                <span className="text-white/60">Duration</span>
                                <span className="text-white">{formatDuration(selectedLog.duration)}</span>
                            </div>

                            <div className="flex items-center justify-between text-sm">
                                <span className="text-white/60">Started</span>
                                <span className="text-white">{formatDate(selectedLog.startedAt)}</span>
                            </div>

                            {selectedLog.completedAt && (
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-white/60">Completed</span>
                                    <span className="text-white">{formatDate(selectedLog.completedAt)}</span>
                                </div>
                            )}
                        </div>

                        <button
                            onClick={() => setSelectedLog(null)}
                            className="btn-secondary w-full mt-6"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
