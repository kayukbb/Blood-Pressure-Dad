import React from 'react';
import type { BloodPressureRecord } from '../types';

interface HistoryGraphProps {
    records: BloodPressureRecord[];
}

export const HistoryGraph: React.FC<HistoryGraphProps> = ({ records }) => {
    // 1. Prepare data
    const sortedRecords = [...records]
        .filter(r => r.type === 'BP')
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    if (sortedRecords.length < 2) {
        return <p className="text-center text-gray-500 p-4">需要至少兩個血壓記錄才能繪製圖表。</p>;
    }
    
    // 2. Define dimensions
    const width = 500;
    const height = 300;
    const margin = { top: 20, right: 30, bottom: 50, left: 40 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // 3. Create scales
    const timestamps = sortedRecords.map(d => new Date(d.timestamp).getTime());
    const minTimestamp = Math.min(...timestamps);
    const maxTimestamp = Math.max(...timestamps);
    
    const allValues = sortedRecords.flatMap(d => [d.sys, d.dia]);
    const yMin = Math.min(...allValues) - 10;
    const yMax = Math.max(...allValues) + 10;

    const xScale = (time: number) => {
        if (maxTimestamp === minTimestamp) return innerWidth / 2;
        return ((time - minTimestamp) / (maxTimestamp - minTimestamp)) * innerWidth;
    }

    const yScale = (value: number) => {
        if (yMax === yMin) return innerHeight / 2;
        return innerHeight - ((value - yMin) / (yMax - yMin)) * innerHeight;
    }

    // 4. Create path strings
    const sysLine = sortedRecords
        .map(d => `${xScale(new Date(d.timestamp).getTime())},${yScale(d.sys)}`)
        .join(' L');

    const diaLine = sortedRecords
        .map(d => `${xScale(new Date(d.timestamp).getTime())},${yScale(d.dia)}`)
        .join(' L');
        
    // 5. Y-axis ticks
    const yTicks = [];
    const tickCount = 5;
    const domain = yMax - yMin;
    if (domain > 0) {
        const step = Math.ceil(domain / tickCount / 10) * 10;
        const startTick = Math.floor(yMin / 10) * 10;

        for (let i = startTick; i <= yMax + step; i += step) {
            if(i >= yMin) yTicks.push(i);
        }
    }
    
    const formatDate = (ts: number) => new Date(ts).toLocaleDateString('zh-HK', { month: '2-digit', day: '2-digit' });

    return (
        <div className="p-4 bg-gray-50 rounded-lg overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[500px]">
                <g transform={`translate(${margin.left}, ${margin.top})`}>
                    {/* Y-axis grid lines and labels */}
                    {yTicks.map(tick => (
                        <g key={tick} transform={`translate(0, ${yScale(tick)})`}>
                            <line x2={innerWidth} stroke="#e5e7eb" strokeDasharray="2,2" />
                            <text x="-10" dy="0.32em" textAnchor="end" fill="#6b7280" fontSize="10">
                                {tick}
                            </text>
                        </g>
                    ))}
                    
                    {/* X-axis labels */}
                     {sortedRecords.map((d) => (
                        <g key={d.id} transform={`translate(${xScale(new Date(d.timestamp).getTime())}, 0)`}>
                           <text y={innerHeight + 20} textAnchor="middle" fill="#6b7280" fontSize="10">
                                {formatDate(new Date(d.timestamp).getTime())}
                           </text>
                        </g>
                     ))}


                    {/* Axis lines */}
                    <line x1="0" y1="0" x2="0" y2={innerHeight} stroke="#d1d5db" />
                    <line x1="0" y1={innerHeight} x2={innerWidth} y2={innerHeight} stroke="#d1d5db" />
                    
                    {/* Axis titles */}
                    <text transform={`rotate(-90)`} y="-30" x={-innerHeight / 2} textAnchor="middle" fill="#374151" fontSize="12">血壓 (mmHg)</text>
                    <text y={innerHeight + 40} x={innerWidth/2} textAnchor="middle" fill="#374151" fontSize="12">日期</text>

                    {/* Lines */}
                    <path d={`M${sysLine}`} fill="none" stroke="#ef4444" strokeWidth="2" />
                    <path d={`M${diaLine}`} fill="none" stroke="#3b82f6" strokeWidth="2" />

                    {/* Points */}
                    {sortedRecords.map(d => (
                        <circle key={`${d.id}-sys`} cx={xScale(new Date(d.timestamp).getTime())} cy={yScale(d.sys)} r="3" fill="#ef4444" />
                    ))}
                    {sortedRecords.map(d => (
                        <circle key={`${d.id}-dia`} cx={xScale(new Date(d.timestamp).getTime())} cy={yScale(d.dia)} r="3" fill="#3b82f6" />
                    ))}
                    
                </g>
                
                 {/* Legend */}
                <g transform={`translate(${width - margin.right - 80}, ${margin.top})`}>
                    <rect x="0" y="0" width="10" height="10" fill="#ef4444" />
                    <text x="15" y="9" fontSize="12" fill="#374151">收縮壓 (SYS)</text>
                    <rect x="0" y="20" width="10" height="10" fill="#3b82f6" />
                    <text x="15" y="29" fontSize="12" fill="#374151">舒張壓 (DIA)</text>
                </g>
            </svg>
        </div>
    );
};