'use client';

import { useEffect, useState } from 'react';
import {
    Database,
    ExternalLink,
    CheckCircle,
    XCircle,
    RefreshCw,
    Loader2
} from 'lucide-react';
import { jobsApi } from '@/lib/api';

interface FeedSource {
    id: string;
    url: string;
    name: string;
    category: string;
    enabled: boolean;
}

export default function SourcesPage() {
    const [sources, setSources] = useState<FeedSource[]>([]);
    const [loading, setLoading] = useState(true);
    const [importing, setImporting] = useState<string | null>(null);

    const fetchSources = async () => {
        try {
            const response = await jobsApi.getSources();
            if (response.data.success && response.data.data) {
                setSources(response.data.data.sources);
            }
        } catch (err) {
            console.error('Failed to fetch sources:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSources();
    }, []);

    const handleImportSource = async (sourceId: string) => {
        try {
            setImporting(sourceId);
            await jobsApi.triggerImport([sourceId]);
        } catch (err) {
            console.error('Failed to trigger import:', err);
        } finally {
            setTimeout(() => setImporting(null), 2000);
        }
    };

    const getCategoryColor = (category: string) => {
        const colors: Record<string, string> = {
            general: 'badge-info',
            smm: 'bg-pink-500/20 text-pink-400 border border-pink-500/30',
            sales: 'bg-green-500/20 text-green-400 border border-green-500/30',
            design: 'bg-purple-500/20 text-purple-400 border border-purple-500/30',
            'data-science': 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
            copywriting: 'bg-orange-500/20 text-orange-400 border border-orange-500/30',
            business: 'bg-teal-500/20 text-teal-400 border border-teal-500/30',
            management: 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30',
            education: 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30',
        };
        return colors[category] || 'badge-info';
    };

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
                        <Database size={32} className="text-primary-400" />
                        Feed Sources
                    </h1>
                    <p className="text-white/60">
                        Manage RSS/XML feed sources for job imports
                    </p>
                </div>

                <div className="text-sm text-white/60">
                    {sources.filter(s => s.enabled).length} of {sources.length} sources enabled
                </div>
            </div>

            {/* Sources Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sources.map((source, index) => (
                    <div
                        key={source.id}
                        className="glass-card animate-fadeIn"
                        style={{ animationDelay: `${index * 0.05}s` }}
                    >
                        <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                                {source.enabled ? (
                                    <CheckCircle size={18} className="text-success-500" />
                                ) : (
                                    <XCircle size={18} className="text-white/30" />
                                )}
                                <span className={`badge ${getCategoryColor(source.category)}`}>
                                    {source.category}
                                </span>
                            </div>
                            <a
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-white/40 hover:text-primary-400 transition-colors"
                            >
                                <ExternalLink size={16} />
                            </a>
                        </div>

                        <h3 className="text-white font-semibold mb-2">{source.name}</h3>

                        <p className="text-xs text-white/40 truncate mb-4" title={source.url}>
                            {source.url}
                        </p>

                        <button
                            onClick={() => handleImportSource(source.id)}
                            disabled={!source.enabled || importing === source.id}
                            className={`btn w-full justify-center text-sm ${source.enabled
                                    ? 'btn-secondary'
                                    : 'bg-white/5 text-white/30 cursor-not-allowed'
                                }`}
                        >
                            {importing === source.id ? (
                                <>
                                    <Loader2 size={14} className="animate-spin" />
                                    Importing...
                                </>
                            ) : (
                                <>
                                    <RefreshCw size={14} />
                                    Import Now
                                </>
                            )}
                        </button>
                    </div>
                ))}
            </div>

            {/* Info Card */}
            <div className="glass-card">
                <h3 className="text-lg font-semibold text-white mb-3">About Feed Sources</h3>
                <div className="text-sm text-white/60 space-y-2">
                    <p>• Feed sources are configured in the server's <code className="text-primary-400">feedSources.ts</code> file.</p>
                    <p>• Enabled sources are automatically imported every hour via cron job.</p>
                    <p>• You can trigger individual imports using the "Import Now" button.</p>
                    <p>• XML/RSS feeds are parsed and job data is extracted automatically.</p>
                </div>
            </div>
        </div>
    );
}
