'use client';

import { useState } from 'react';
import { Download, FileText, FileJson, Loader2 } from 'lucide-react';

interface ExportButtonProps {
    category?: string;
}

export default function ExportButton({ category }: ExportButtonProps) {
    const [exporting, setExporting] = useState<'csv' | 'json' | null>(null);
    const [showMenu, setShowMenu] = useState(false);

    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

    const handleExport = async (format: 'csv' | 'json') => {
        try {
            setExporting(format);

            const params = new URLSearchParams();
            if (category) params.append('category', category);
            params.append('limit', '5000');

            const url = `${API_URL}/export/jobs/${format}?${params.toString()}`;

            // Open in new tab for download
            window.open(url, '_blank');
        } catch (error) {
            console.error('Export failed:', error);
        } finally {
            setTimeout(() => {
                setExporting(null);
                setShowMenu(false);
            }, 1000);
        }
    };

    return (
        <div className="relative">
            <button
                onClick={() => setShowMenu(!showMenu)}
                className="btn-secondary"
            >
                <Download size={16} />
                Export
            </button>

            {showMenu && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowMenu(false)}
                    />

                    {/* Menu */}
                    <div className="absolute right-0 mt-2 w-48 glass rounded-xl overflow-hidden z-50 animate-fadeIn">
                        <button
                            onClick={() => handleExport('csv')}
                            disabled={exporting === 'csv'}
                            className="w-full px-4 py-3 flex items-center gap-3 text-left text-white/80 hover:bg-white/10 hover:text-white transition-colors"
                        >
                            {exporting === 'csv' ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <FileText size={16} />
                            )}
                            Export as CSV
                        </button>
                        <button
                            onClick={() => handleExport('json')}
                            disabled={exporting === 'json'}
                            className="w-full px-4 py-3 flex items-center gap-3 text-left text-white/80 hover:bg-white/10 hover:text-white transition-colors border-t border-white/10"
                        >
                            {exporting === 'json' ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <FileJson size={16} />
                            )}
                            Export as JSON
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
