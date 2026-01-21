import xml2js from 'xml2js';
import { logger } from '../utils';
import { ParsedJob } from '../types';
import { generateJobGuid, stripHtml, parseDate } from '../utils/helpers';

/**
 * XML Parser Service
 * Handles conversion of XML feed data to JSON format
 */
class XMLParserService {
    private parser: xml2js.Parser;

    constructor() {
        this.parser = new xml2js.Parser({
            explicitArray: false,
            trim: true,
            normalize: true,
            normalizeTags: false,
            explicitRoot: false,
        });
    }

    /**
     * Parse XML string to JSON and extract job items
     */
    async parseXML(xmlData: string): Promise<ParsedJob[]> {
        try {
            const result = await this.parser.parseStringPromise(xmlData);

            // Handle RSS 2.0 feed structure
            if (result.channel?.item) {
                return this.parseRSSItems(result.channel.item);
            }

            // Handle RSS with rss wrapper
            if (result.rss?.channel?.item) {
                return this.parseRSSItems(result.rss.channel.item);
            }

            // Handle Atom feed structure
            if (result.entry) {
                return this.parseAtomEntries(result.entry);
            }

            // Handle feed wrapper
            if (result.feed?.entry) {
                return this.parseAtomEntries(result.feed.entry);
            }

            logger.warn('Unknown feed format, returning empty array');
            return [];
        } catch (error) {
            logger.error('XML parsing error:', error);
            throw new Error(`Failed to parse XML: ${(error as Error).message}`);
        }
    }

    /**
     * Parse RSS 2.0 items
     */
    private parseRSSItems(items: unknown): ParsedJob[] {
        // Ensure items is always an array
        const itemArray = Array.isArray(items) ? items : [items];

        return itemArray
            .map((item) => this.normalizeRSSItem(item))
            .filter((job): job is ParsedJob => job !== null);
    }

    /**
     * Parse Atom feed entries
     */
    private parseAtomEntries(entries: unknown): ParsedJob[] {
        const entryArray = Array.isArray(entries) ? entries : [entries];

        return entryArray
            .map((entry) => this.normalizeAtomEntry(entry))
            .filter((job): job is ParsedJob => job !== null);
    }

    /**
     * Normalize RSS item to ParsedJob format
     */
    private normalizeRSSItem(item: any): ParsedJob | null {
        try {
            // Extract GUID (can be an object with _ property or string)
            const guidValue = item.guid?._ || item.guid || item.link || '';

            // Extract title
            const title = this.extractText(item.title);
            if (!title) {
                logger.debug('Skipping item without title');
                return null;
            }

            // Extract link
            const link = this.extractText(item.link);
            if (!link) {
                logger.debug('Skipping item without link');
                return null;
            }

            // Extract description - try multiple possible fields
            const description = this.extractDescription(item);
            if (!description) {
                logger.debug('Skipping item without description');
                return null;
            }

            return {
                guid: generateJobGuid(guidValue, link, title),
                title: title.slice(0, 500),
                company: this.extractCompany(item),
                location: this.extractLocation(item),
                description: description,
                link: link,
                pubDate: item.pubDate || item.pubdate || new Date().toISOString(),
                category: this.extractCategory(item),
                salary: this.extractSalary(item),
                jobType: this.extractJobType(item),
            };
        } catch (error) {
            logger.debug('Failed to parse RSS item:', error);
            return null;
        }
    }

    /**
     * Normalize Atom entry to ParsedJob format
     */
    private normalizeAtomEntry(entry: any): ParsedJob | null {
        try {
            const title = this.extractText(entry.title);
            if (!title) return null;

            // Atom links can be objects with href attribute
            const link = entry.link?.href || entry.link?.['$']?.href ||
                this.extractText(entry.link) || '';
            if (!link) return null;

            const description = entry.content?._ || entry.content ||
                entry.summary?._ || entry.summary || '';
            if (!description) return null;

            return {
                guid: entry.id || link,
                title: title.slice(0, 500),
                company: this.extractCompany(entry),
                location: 'Remote',
                description: typeof description === 'string' ? description : JSON.stringify(description),
                link: link,
                pubDate: entry.published || entry.updated || new Date().toISOString(),
                category: this.extractCategory(entry),
            };
        } catch (error) {
            logger.debug('Failed to parse Atom entry:', error);
            return null;
        }
    }

    /**
     * Extract text from various formats
     */
    private extractText(value: unknown): string {
        if (!value) return '';
        if (typeof value === 'string') return value.trim();
        if (typeof value === 'object' && '_' in (value as any)) {
            return String((value as any)._).trim();
        }
        return String(value).trim();
    }

    /**
     * Extract description from item
     */
    private extractDescription(item: any): string {
        // Try various description fields
        const sources = [
            item.description,
            item['content:encoded'],
            item.content,
            item.summary,
        ];

        for (const source of sources) {
            const text = this.extractText(source);
            if (text) {
                // Strip HTML and limit length
                return stripHtml(text).slice(0, 10000);
            }
        }

        return '';
    }

    /**
     * Extract company name from item
     */
    private extractCompany(item: any): string {
        const sources = [
            item['dc:creator'],
            item.author?.name,
            item.author,
            item.creator,
            item.company,
            item['job:company'],
        ];

        for (const source of sources) {
            const text = this.extractText(source);
            if (text && text !== 'Unknown') {
                return text.slice(0, 200);
            }
        }

        return 'Unknown Company';
    }

    /**
     * Extract location from item
     */
    private extractLocation(item: any): string {
        const sources = [
            item.location,
            item['job:location'],
            item.region,
            item['geo:region'],
        ];

        for (const source of sources) {
            const text = this.extractText(source);
            if (text) {
                return text.slice(0, 200);
            }
        }

        return 'Remote';
    }

    /**
     * Extract category from item
     */
    private extractCategory(item: any): string | undefined {
        const category = item.category;
        if (!category) return undefined;

        if (typeof category === 'string') return category;
        if (Array.isArray(category)) {
            return this.extractText(category[0]);
        }
        return this.extractText(category);
    }

    /**
     * Extract salary from item (if available)
     */
    private extractSalary(item: any): string | undefined {
        const sources = [
            item.salary,
            item['job:salary'],
            item.compensation,
        ];

        for (const source of sources) {
            const text = this.extractText(source);
            if (text) return text;
        }

        return undefined;
    }

    /**
     * Extract job type from item
     */
    private extractJobType(item: any): string | undefined {
        const sources = [
            item.jobType,
            item['job:type'],
            item.type,
            item.employmentType,
        ];

        for (const source of sources) {
            const text = this.extractText(source);
            if (text) {
                const normalized = text.toLowerCase();
                if (normalized.includes('full')) return 'full-time';
                if (normalized.includes('part')) return 'part-time';
                if (normalized.includes('contract')) return 'contract';
                if (normalized.includes('freelance')) return 'freelance';
                if (normalized.includes('intern')) return 'internship';
                return text;
            }
        }

        return undefined;
    }
}

// Export singleton instance
export const xmlParserService = new XMLParserService();
export default xmlParserService;
