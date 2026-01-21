'use client';

import { useEffect, useState } from 'react';
import {
    Briefcase,
    Search,
    ExternalLink,
    MapPin,
    Building,
    Clock,
    Filter
} from 'lucide-react';
import { jobsApi, Job } from '@/lib/api';
import { formatRelativeTime, truncateUrl } from '@/lib/utils';
import Pagination from '@/components/ui/Pagination';
import { SkeletonTable } from '@/components/ui/LoadingSpinner';
import ExportButton from '@/components/ui/ExportButton';

export default function JobsPage() {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [category, setCategory] = useState('');
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        pages: 0,
    });

    const categories = [
        'general',
        'smm',
        'sales',
        'design',
        'data-science',
        'copywriting',
        'business',
        'management',
        'education',
    ];

    const fetchJobs = async (page = 1) => {
        try {
            setLoading(true);
            const params: any = { page, limit: 10 };
            if (category) params.category = category;
            if (searchQuery) params.search = searchQuery;

            const response = await jobsApi.getAll(params);

            if (response.data.success && response.data.data) {
                setJobs(response.data.data.jobs);
                if (response.data.pagination) {
                    setPagination(response.data.pagination);
                }
            }
        } catch (err) {
            console.error('Failed to fetch jobs:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchJobs();
    }, [category]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        fetchJobs(1);
    };

    const getJobTypeColor = (type: string) => {
        switch (type.toLowerCase()) {
            case 'full-time':
                return 'badge-success';
            case 'part-time':
                return 'badge-info';
            case 'contract':
                return 'badge-warning';
            case 'freelance':
                return 'bg-accent-500/20 text-accent-400 border border-accent-500/30';
            default:
                return 'badge-info';
        }
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                        <Briefcase size={32} className="text-primary-400" />
                        Jobs
                    </h1>
                    <p className="text-white/60">
                        Browse all imported job listings ({pagination.total} total)
                    </p>
                </div>
                <ExportButton category={category || undefined} />
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4">
                {/* Search */}
                <form onSubmit={handleSearch} className="flex-1">
                    <div className="relative">
                        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                        <input
                            type="text"
                            placeholder="Search jobs by title, company, or description..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="input pl-12 pr-4"
                        />
                    </div>
                </form>

                {/* Category Filter */}
                <div className="relative">
                    <Filter size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="input pl-12 pr-8 appearance-none cursor-pointer min-w-[200px]"
                    >
                        <option value="">All Categories</option>
                        {categories.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat.charAt(0).toUpperCase() + cat.slice(1).replace('-', ' ')}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Jobs Grid */}
            {loading ? (
                <SkeletonTable rows={5} />
            ) : jobs.length === 0 ? (
                <div className="glass-card text-center py-12">
                    <Briefcase size={48} className="mx-auto mb-3 text-white/30" />
                    <p className="text-white/50">No jobs found</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {jobs.map((job, index) => (
                        <div
                            key={job._id}
                            className="glass-card animate-fadeIn hover:border-primary-500/30"
                            style={{ animationDelay: `${index * 0.05}s` }}
                        >
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="flex-1">
                                    <div className="flex items-start gap-4">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center flex-shrink-0">
                                            <Building size={24} className="text-primary-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-lg font-semibold text-white mb-1 truncate">
                                                {job.title}
                                            </h3>
                                            <div className="flex flex-wrap items-center gap-3 text-sm text-white/60">
                                                <span className="flex items-center gap-1">
                                                    <Building size={14} />
                                                    {job.company}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <MapPin size={14} />
                                                    {job.location}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Clock size={14} />
                                                    {formatRelativeTime(job.publishedAt)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3">
                                    <span className={`badge ${getJobTypeColor(job.jobType)}`}>
                                        {job.jobType}
                                    </span>
                                    <span className="badge badge-info">
                                        {job.category}
                                    </span>
                                    <a
                                        href={job.applicationUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn-primary text-sm py-2"
                                    >
                                        Apply
                                        <ExternalLink size={14} />
                                    </a>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Pagination */}
            {!loading && pagination.pages > 1 && (
                <Pagination
                    currentPage={pagination.page}
                    totalPages={pagination.pages}
                    onPageChange={(page) => fetchJobs(page)}
                />
            )}
        </div>
    );
}
