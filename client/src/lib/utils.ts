import { format, formatDistanceToNow, parseISO } from 'date-fns';

/**
 * Format a date string to readable format
 */
export function formatDate(dateString: string | null | undefined): string {
    if (!dateString) return 'N/A';
    try {
        return format(parseISO(dateString), 'MMM dd, yyyy HH:mm');
    } catch {
        return 'Invalid date';
    }
}

/**
 * Format date to relative time (e.g., "2 hours ago")
 */
export function formatRelativeTime(dateString: string | null | undefined): string {
    if (!dateString) return 'N/A';
    try {
        return formatDistanceToNow(parseISO(dateString), { addSuffix: true });
    } catch {
        return 'Invalid date';
    }
}

/**
 * Format duration in milliseconds to human readable
 */
export function formatDuration(ms: number | undefined): string {
    if (!ms) return 'N/A';

    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    if (ms < 3600000) return `${(ms / 60000).toFixed(1)}m`;
    return `${(ms / 3600000).toFixed(1)}h`;
}

/**
 * Format number with thousands separator
 */
export function formatNumber(num: number): string {
    return new Intl.NumberFormat().format(num);
}

/**
 * Truncate URL for display
 */
export function truncateUrl(url: string, maxLength = 50): string {
    if (url.length <= maxLength) return url;

    try {
        const urlObj = new URL(url);
        const shortened = `${urlObj.hostname}${urlObj.pathname.slice(0, 20)}...`;
        return shortened.length <= maxLength ? shortened : url.slice(0, maxLength) + '...';
    } catch {
        return url.slice(0, maxLength) + '...';
    }
}

/**
 * Get status color class
 */
export function getStatusColor(status: string): string {
    switch (status.toLowerCase()) {
        case 'completed':
            return 'badge-success';
        case 'processing':
        case 'pending':
            return 'badge-warning';
        case 'failed':
            return 'badge-danger';
        default:
            return 'badge-info';
    }
}

/**
 * Get category color for charts
 */
export function getCategoryColor(index: number): string {
    const colors = [
        '#0ea5e9', // primary
        '#d946ef', // accent
        '#22c55e', // success
        '#f59e0b', // warning
        '#ef4444', // danger
        '#8b5cf6', // purple
        '#ec4899', // pink
        '#14b8a6', // teal
        '#f97316', // orange
        '#6366f1', // indigo
    ];
    return colors[index % colors.length];
}

/**
 * Class name utility
 */
export function cn(...classes: (string | undefined | null | false)[]): string {
    return classes.filter(Boolean).join(' ');
}
