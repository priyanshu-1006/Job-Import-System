'use client';

import { LucideIcon } from 'lucide-react';
import { formatNumber } from '@/lib/utils';

interface StatCardProps {
    title: string;
    value: number | string;
    subtitle?: string;
    icon: LucideIcon;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    colorFrom: string;
    colorTo: string;
}

export default function StatCard({
    title,
    value,
    subtitle,
    icon: Icon,
    trend,
    colorFrom,
    colorTo,
}: StatCardProps) {
    return (
        <div
            className="glass-card relative overflow-hidden group"
            style={{
                '--stat-color-from': colorFrom,
                '--stat-color-to': colorTo,
            } as React.CSSProperties}
        >
            {/* Top gradient bar */}
            <div
                className="absolute top-0 left-0 right-0 h-1 opacity-80"
                style={{
                    background: `linear-gradient(90deg, ${colorFrom}, ${colorTo})`,
                }}
            />

            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm text-white/60 mb-1">{title}</p>
                    <p className="text-3xl font-bold text-white">
                        {typeof value === 'number' ? formatNumber(value) : value}
                    </p>
                    {subtitle && (
                        <p className="text-xs text-white/50 mt-1">{subtitle}</p>
                    )}
                    {trend && (
                        <div className="flex items-center gap-1 mt-2">
                            <span
                                className={`text-xs font-medium ${trend.isPositive ? 'text-success-500' : 'text-danger-500'
                                    }`}
                            >
                                {trend.isPositive ? '+' : '-'}{trend.value}%
                            </span>
                            <span className="text-xs text-white/40">vs last week</span>
                        </div>
                    )}
                </div>

                {/* Icon */}
                <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                    style={{
                        background: `linear-gradient(135deg, ${colorFrom}20, ${colorTo}20)`,
                    }}
                >
                    <Icon
                        size={24}
                        style={{
                            color: colorFrom,
                        }}
                    />
                </div>
            </div>

            {/* Decorative element */}
            <div
                className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full opacity-10 blur-2xl"
                style={{
                    background: `linear-gradient(135deg, ${colorFrom}, ${colorTo})`,
                }}
            />
        </div>
    );
}
