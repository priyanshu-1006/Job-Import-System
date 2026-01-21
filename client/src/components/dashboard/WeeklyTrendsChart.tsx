'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface WeeklyTrendsChartProps {
    today: {
        newJobs: number;
        updatedJobs: number;
        failedJobs: number;
        importsRun: number;
    };
    thisWeek: {
        newJobs: number;
        updatedJobs: number;
        failedJobs: number;
        importsRun: number;
    };
    loading?: boolean;
}

export default function WeeklyTrendsChart({ today, thisWeek, loading }: WeeklyTrendsChartProps) {
    if (loading) {
        return (
            <div className="glass-card h-80">
                <h3 className="text-lg font-semibold text-white mb-4">Weekly Trends</h3>
                <div className="flex items-center justify-center h-60">
                    <div className="skeleton w-full h-48 rounded" />
                </div>
            </div>
        );
    }

    const data = [
        {
            name: 'Today',
            'New Jobs': today.newJobs,
            'Updated': today.updatedJobs,
            'Failed': today.failedJobs,
        },
        {
            name: 'This Week',
            'New Jobs': thisWeek.newJobs,
            'Updated': thisWeek.updatedJobs,
            'Failed': thisWeek.failedJobs,
        },
    ];

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="glass rounded-lg px-4 py-3">
                    <p className="text-sm font-medium text-white mb-2">{label}</p>
                    {payload.map((entry: any, index: number) => (
                        <p key={index} className="text-xs" style={{ color: entry.color }}>
                            {entry.name}: {entry.value}
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <div className="glass-card h-80">
            <h3 className="text-lg font-semibold text-white mb-4">Import Comparison</h3>

            <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis
                        dataKey="name"
                        tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                    />
                    <YAxis
                        tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }}
                        axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                        wrapperStyle={{ paddingTop: '10px' }}
                        formatter={(value) => (
                            <span className="text-xs text-white/70">{value}</span>
                        )}
                    />
                    <Bar dataKey="New Jobs" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Updated" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Failed" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
