'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { getCategoryColor } from '@/lib/utils';

interface CategoryChartProps {
    data: Array<{ category: string; count: number }>;
    loading?: boolean;
}

export default function CategoryChart({ data, loading }: CategoryChartProps) {
    if (loading) {
        return (
            <div className="glass-card h-80">
                <h3 className="text-lg font-semibold text-white mb-4">Jobs by Category</h3>
                <div className="flex items-center justify-center h-60">
                    <div className="skeleton w-48 h-48 rounded-full" />
                </div>
            </div>
        );
    }

    const chartData = data.map((item, index) => ({
        name: item.category || 'Unknown',
        value: item.count,
        color: getCategoryColor(index),
    }));

    const CustomTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="glass rounded-lg px-3 py-2">
                    <p className="text-sm font-medium text-white">{payload[0].name}</p>
                    <p className="text-xs text-white/70">{payload[0].value} jobs</p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="glass-card h-80">
            <h3 className="text-lg font-semibold text-white mb-4">Jobs by Category</h3>

            {data.length === 0 ? (
                <div className="flex items-center justify-center h-60 text-white/50">
                    No data available
                </div>
            ) : (
                <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                        <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            paddingAngle={2}
                            dataKey="value"
                        >
                            {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend
                            layout="horizontal"
                            verticalAlign="bottom"
                            align="center"
                            wrapperStyle={{ paddingTop: '10px' }}
                            formatter={(value) => (
                                <span className="text-xs text-white/70">{value}</span>
                            )}
                        />
                    </PieChart>
                </ResponsiveContainer>
            )}
        </div>
    );
}
