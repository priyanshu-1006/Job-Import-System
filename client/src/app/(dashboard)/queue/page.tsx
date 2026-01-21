'use client';

import { useEffect, useState } from 'react';
import {
    Activity,
    Pause,
    Play,
    RefreshCw,
    Trash2,
    AlertCircle,
    CheckCircle,
    Clock,
    Loader2
} from 'lucide-react';
import { queueApi, QueueStatus } from '@/lib/api';

export default function QueuePage() {
    const [status, setStatus] = useState<QueueStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const fetchStatus = async () => {
        try {
            const response = await queueApi.getStatus();
            if (response.data.success && response.data.data) {
                setStatus(response.data.data);
            }
        } catch (err) {
            console.error('Failed to fetch queue status:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStatus();
        const interval = setInterval(fetchStatus, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleAction = async (action: 'pause' | 'resume' | 'retry' | 'clean' | 'drain') => {
        try {
            setActionLoading(action);

            switch (action) {
                case 'pause':
                    await queueApi.pause();
                    break;
                case 'resume':
                    await queueApi.resume();
                    break;
                case 'retry':
                    await queueApi.retryFailed();
                    break;
                case 'clean':
                    await queueApi.clean();
                    break;
                case 'drain':
                    await queueApi.drain();
                    break;
            }

            await fetchStatus();
        } catch (err) {
            console.error(`Failed to ${action} queue:`, err);
        } finally {
            setActionLoading(null);
        }
    };

    const StatBox = ({
        label,
        value,
        color
    }: {
        label: string;
        value: number;
        color: string;
    }) => (
        <div className="glass-card text-center">
            <p className={`text-4xl font-bold mb-2`} style={{ color }}>{value}</p>
            <p className="text-sm text-white/60">{label}</p>
        </div>
    );

    if (loading) {
        return (
            <div className="min-h-[400px] flex items-center justify-center">
                <Loader2 size={40} className="text-primary-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                        <Activity size={32} className="text-primary-400" />
                        Queue Management
                    </h1>
                    <p className="text-white/60">
                        Monitor and control the job processing queue
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {status?.status === 'active' ? (
                        <div className="flex items-center gap-2 text-success-500">
                            <div className="w-3 h-3 rounded-full bg-success-500 animate-pulse" />
                            <span className="text-sm font-medium">Active</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 text-warning-500">
                            <div className="w-3 h-3 rounded-full bg-warning-500" />
                            <span className="text-sm font-medium">Paused</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <StatBox
                    label="Waiting"
                    value={status?.counts.waiting || 0}
                    color="#f59e0b"
                />
                <StatBox
                    label="Active"
                    value={status?.counts.active || 0}
                    color="#0ea5e9"
                />
                <StatBox
                    label="Completed"
                    value={status?.counts.completed || 0}
                    color="#22c55e"
                />
                <StatBox
                    label="Failed"
                    value={status?.counts.failed || 0}
                    color="#ef4444"
                />
                <StatBox
                    label="Delayed"
                    value={status?.counts.delayed || 0}
                    color="#d946ef"
                />
            </div>

            {/* Actions */}
            <div className="glass-card">
                <h3 className="text-lg font-semibold text-white mb-4">Queue Actions</h3>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {/* Pause/Resume */}
                    {status?.status === 'active' ? (
                        <button
                            onClick={() => handleAction('pause')}
                            disabled={actionLoading === 'pause'}
                            className="btn-secondary justify-center"
                        >
                            {actionLoading === 'pause' ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Pause size={16} />
                            )}
                            Pause Queue
                        </button>
                    ) : (
                        <button
                            onClick={() => handleAction('resume')}
                            disabled={actionLoading === 'resume'}
                            className="btn-success justify-center"
                        >
                            {actionLoading === 'resume' ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <Play size={16} />
                            )}
                            Resume Queue
                        </button>
                    )}

                    {/* Retry Failed */}
                    <button
                        onClick={() => handleAction('retry')}
                        disabled={actionLoading === 'retry' || (status?.counts.failed || 0) === 0}
                        className="btn-secondary justify-center"
                    >
                        {actionLoading === 'retry' ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <RefreshCw size={16} />
                        )}
                        Retry Failed
                    </button>

                    {/* Refresh Status */}
                    <button
                        onClick={fetchStatus}
                        className="btn-secondary justify-center"
                    >
                        <RefreshCw size={16} />
                        Refresh
                    </button>

                    {/* Clean Queue */}
                    <button
                        onClick={() => handleAction('clean')}
                        disabled={actionLoading === 'clean'}
                        className="btn-secondary justify-center"
                    >
                        {actionLoading === 'clean' ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <Trash2 size={16} />
                        )}
                        Clean Old
                    </button>

                    {/* Drain Queue */}
                    <button
                        onClick={() => handleAction('drain')}
                        disabled={actionLoading === 'drain' || (status?.counts.waiting || 0) === 0}
                        className="btn-danger justify-center"
                    >
                        {actionLoading === 'drain' ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <AlertCircle size={16} />
                        )}
                        Drain Queue
                    </button>
                </div>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="glass-card">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <CheckCircle size={20} className="text-success-500" />
                        Queue Health
                    </h3>
                    <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-white/60">Queue Name</span>
                            <span className="text-white font-mono">{status?.queue}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-white/60">Status</span>
                            <span className={status?.status === 'active' ? 'text-success-500' : 'text-warning-500'}>
                                {status?.status?.toUpperCase()}
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-white/60">Processing Rate</span>
                            <span className="text-white">~100 jobs/min</span>
                        </div>
                    </div>
                </div>

                <div className="glass-card">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <Clock size={20} className="text-primary-400" />
                        Quick Info
                    </h3>
                    <div className="space-y-3 text-sm text-white/70">
                        <p>• <strong>Waiting:</strong> Jobs queued and ready to process</p>
                        <p>• <strong>Active:</strong> Jobs currently being processed</p>
                        <p>• <strong>Completed:</strong> Successfully processed jobs</p>
                        <p>• <strong>Failed:</strong> Jobs that failed (can be retried)</p>
                        <p>• <strong>Delayed:</strong> Jobs scheduled for later processing</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
