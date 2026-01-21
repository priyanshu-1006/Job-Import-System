/**
 * Feed Source Configuration
 * 
 * Each feed source contains:
 * - id: Unique identifier for the source
 * - url: The RSS/XML feed URL
 * - name: Human-readable name
 * - category: Job category for classification
 * - type: Feed type (rss or xml)
 * - enabled: Whether to include in scheduled imports
 */

export interface FeedSource {
    id: string;
    url: string;
    name: string;
    category: string;
    type: 'rss' | 'xml';
    enabled: boolean;
}

export const FEED_SOURCES: FeedSource[] = [
    {
        id: 'jobicy-all',
        url: 'https://jobicy.com/?feed=job_feed',
        name: 'Jobicy - All Jobs',
        category: 'general',
        type: 'rss',
        enabled: true,
    },
    {
        id: 'jobicy-smm',
        url: 'https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time',
        name: 'Jobicy - Social Media Marketing',
        category: 'smm',
        type: 'rss',
        enabled: true,
    },
    {
        id: 'jobicy-seller-france',
        url: 'https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france',
        name: 'Jobicy - Sales (France)',
        category: 'sales',
        type: 'rss',
        enabled: true,
    },
    {
        id: 'jobicy-design',
        url: 'https://jobicy.com/?feed=job_feed&job_categories=design-multimedia',
        name: 'Jobicy - Design & Multimedia',
        category: 'design',
        type: 'rss',
        enabled: true,
    },
    {
        id: 'jobicy-data-science',
        url: 'https://jobicy.com/?feed=job_feed&job_categories=data-science',
        name: 'Jobicy - Data Science',
        category: 'data-science',
        type: 'rss',
        enabled: true,
    },
    {
        id: 'jobicy-copywriting',
        url: 'https://jobicy.com/?feed=job_feed&job_categories=copywriting',
        name: 'Jobicy - Copywriting',
        category: 'copywriting',
        type: 'rss',
        enabled: true,
    },
    {
        id: 'jobicy-business',
        url: 'https://jobicy.com/?feed=job_feed&job_categories=business',
        name: 'Jobicy - Business',
        category: 'business',
        type: 'rss',
        enabled: true,
    },
    {
        id: 'jobicy-management',
        url: 'https://jobicy.com/?feed=job_feed&job_categories=management',
        name: 'Jobicy - Management',
        category: 'management',
        type: 'rss',
        enabled: true,
    },
    {
        id: 'higheredjobs',
        url: 'https://www.higheredjobs.com/rss/articleFeed.cfm',
        name: 'HigherEdJobs - Articles',
        category: 'education',
        type: 'rss',
        enabled: true,
    },
];

/**
 * Get all enabled feed sources
 */
export const getEnabledFeeds = (): FeedSource[] => {
    return FEED_SOURCES.filter((source) => source.enabled);
};

/**
 * Get feed source by ID
 */
export const getFeedById = (id: string): FeedSource | undefined => {
    return FEED_SOURCES.find((source) => source.id === id);
};

/**
 * Get feeds by category
 */
export const getFeedsByCategory = (category: string): FeedSource[] => {
    return FEED_SOURCES.filter((source) => source.category === category && source.enabled);
};

export default FEED_SOURCES;
