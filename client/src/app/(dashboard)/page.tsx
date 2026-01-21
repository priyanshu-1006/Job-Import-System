'use client';

import { useEffect, useState } from 'react';
import {
    Briefcase,
    TrendingUp,
    Clock,
    AlertCircle,
    RefreshCw,
    Zap
} from 'lucide-react';
import { dashboardApi, DashboardStats, RecentImport, jobsApi } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';
import StatCard from '@/components/ui/StatCard';
import RecentImportsTable from '@/components/dashboard/RecentImportsTable';
import CategoryChart from '@/components/dashboard/CategoryChart';
import { SkeletonCard } from '@/components/ui/LoadingSpinner';

export default function DashboardPage() {
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [recentImports, setRecentImports] = useState<RecentImport[]>([]);
    const [loading, setLoading] = useState(true);
    const [importing, setImporting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            setError(null);
            const [statsRes, importsRes] = await Promise.all([
                dashboardApi.getStats(),
                dashboardApi.getRecentImports(5),
            ]);

            if (statsRes.data.success && statsRes.data.data) {
                setStats(statsRes.data.data);
            }
            if (importsRes.data.success && importsRes.data.data) {
                setRecentImports(importsRes.data.data.imports);
            }
        } catch (err) {
            console.error('Failed to fetch dashboard data:', err);
            setError('Failed to load dashboard data. Make sure the API server is running.');
        } finally {
            setLoading(false);
        }
    };

    const handleTriggerImport = async () => {
        try {
            setImporting(true);
            await jobsApi.triggerImport();
            // Refresh data after a short delay
            setTimeout(() => {
                fetchData();
                setImporting(false);
            }, 2000);
        } catch (err) {
            console.error('Failed to trigger import:', err);
            setImporting(false);
        }
    };

    useEffect(() => {
        fetchData();

        // Auto-refresh every 30 seconds
        const interval = setInterval(fetchData, 30000);
        return () => clearInterval(interval);
    }, []);

    if (error) {
        return (
            <div className="min-h-[400px] flex flex-col items-center justify-center">
                <AlertCircle size={48} className="text-danger-500 mb-4" />
                <h2 className="text-xl font-semibold text-white mb-2">Connection Error</h2>
                <p className="text-white/60 text-center max-w-md mb-4">{error}</p>
                <button onClick={fetchData} className="btn-primary">
                    <RefreshCw size={16} />
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
                    <p className="text-white/60">
                        {stats?.overview.lastImportAt
                            ? `Last import ${formatRelativeTime(stats.overview.lastImportAt)}`
                            : 'No imports yet'}
                    </p>
                </div>

                <button
                    onClick={handleTriggerImport}
                    disabled={importing}
                    className="btn-primary"
                >
                    {importing ? (
                        <>
                            <RefreshCw size={16} className="animate-spin" />
                            Importing...
                        </>
                    ) : (
                        <>
                            <Zap size={16} />
                            Trigger Import
                        </>
                    )}
                </button>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {loading ? (
                    <>
                        <SkeletonCard />
                        <SkeletonCard />
                        <SkeletonCard />
                        <SkeletonCard />
                    </>
                ) : (
                    <>
                        <StatCard
                            title="Total Jobs"
                            value={stats?.overview.totalJobs || 0}
                            subtitle={`${stats?.overview.activeJobs || 0} active`}
                            icon={Briefcase}
                            colorFrom="#0ea5e9"
                            colorTo="#0284c7"
                        />
                        <StatCard
                            title="New Today"
                            value={stats?.today.newJobs || 0}
                            subtitle={`${stats?.today.updatedJobs || 0} updated`}
                            icon={TrendingUp}
                            trend={
                                stats?.thisWeek.newJobs
                                    ? { value: Math.round((stats.today.newJobs / stats.thisWeek.newJobs) * 100), isPositive: true }
                                    : undefined
                            }
                            colorFrom="#22c55e"
                            colorTo="#16a34a"
                        />
                        <StatCard
                            title="Imports Today"
                            value={stats?.today.importsRun || 0}
                            subtitle={`${stats?.overview.totalSources || 0} sources`}
                            icon={Clock}
                            colorFrom="#d946ef"
                            colorTo="#a21caf"
                        />
                        <StatCard
                            title="Failed Today"
                            value={stats?.today.failedJobs || 0}
                            subtitle={`${stats?.thisWeek.failedJobs || 0} this week`}
                            icon={AlertCircle}
                            colorFrom="#f59e0b"
                            colorTo="#d97706"
                        />
                    </>
                )}
            </div>

            {/* Charts & Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <CategoryChart
                    data={stats?.byCategory || []}
                    loading={loading}
                />
                <RecentImportsTable
                    imports={recentImports}
                    loading={loading}
                />
            </div>

            {/* This Week Summary */}
            {!loading && stats && (
                <div className="glass-card">
                    <h3 className="text-lg font-semibold text-white mb-4">This Week Summary</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center p-4 rounded-xl bg-white/5">
                            <p className="text-2xl font-bold text-success-500">{stats.thisWeek.newJobs}</p>
                            <p className="text-sm text-white/60">New Jobs</p>
                        </div>
                        <div className="text-center p-4 rounded-xl bg-white/5">
                            <p className="text-2xl font-bold text-primary-400">{stats.thisWeek.updatedJobs}</p>
                            <p className="text-sm text-white/60">Updated</p>
                        </div>
                        <div className="text-center p-4 rounded-xl bg-white/5">
                            <p className="text-2xl font-bold text-warning-500">{stats.thisWeek.failedJobs}</p>
                            <p className="text-sm text-white/60">Failed</p>
                        </div>
                        <div className="text-center p-4 rounded-xl bg-white/5">
                            <p className="text-2xl font-bold text-accent-500">{stats.thisWeek.importsRun}</p>
                            <p className="text-sm text-white/60">Import Runs</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
