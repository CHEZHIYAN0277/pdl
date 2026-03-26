import React, { useMemo } from 'react';

/**
 * RiskTimeline – SVG chart showing risk score progression over conversation
 * Props:
 *   history – array of { score, level, timestamp, symptoms }
 */
export default function RiskTimeline({ history = [] }) {
    if (history.length === 0) return null;

    const width = 320;
    const height = 140;
    const paddingX = 35;
    const paddingTop = 15;
    const paddingBottom = 25;
    const chartW = width - paddingX * 2;
    const chartH = height - paddingTop - paddingBottom;
    const maxScore = 15;

    const points = useMemo(() => {
        return history.map((entry, i) => {
            const x = paddingX + (history.length === 1 ? chartW / 2 : (i / (history.length - 1)) * chartW);
            const y = paddingTop + chartH - (entry.score / maxScore) * chartH;
            return { x, y, ...entry };
        });
    }, [history]);

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

    const getColor = (level) => {
        if (level === 'High') return '#ef4444';
        if (level === 'Moderate') return '#f59e0b';
        return '#10b981';
    };

    return (
        <div className="glass-card p-4 animate-fade-in">
            <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wider mb-3">
                📊 Risk History
            </h3>
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ overflow: 'visible' }}>
                {/* Zone bands */}
                <rect x={paddingX} y={paddingTop} width={chartW}
                    height={chartH * (1 - 7 / maxScore)} rx="2"
                    fill="rgba(239,68,68,0.06)" />
                <rect x={paddingX} y={paddingTop + chartH * (1 - 7 / maxScore)} width={chartW}
                    height={chartH * (4 / maxScore)} rx="2"
                    fill="rgba(245,158,11,0.06)" />
                <rect x={paddingX} y={paddingTop + chartH * (1 - 3 / maxScore)} width={chartW}
                    height={chartH * (3 / maxScore)} rx="2"
                    fill="rgba(16,185,129,0.06)" />

                {/* Threshold lines */}
                {[3, 7].map(threshold => {
                    const y = paddingTop + chartH - (threshold / maxScore) * chartH;
                    return (
                        <g key={threshold}>
                            <line x1={paddingX} y1={y} x2={paddingX + chartW} y2={y}
                                stroke="rgba(255,255,255,0.1)" strokeWidth="1" strokeDasharray="4 3" />
                            <text x={paddingX - 5} y={y + 3} textAnchor="end"
                                className="text-[9px]" fill="rgba(255,255,255,0.3)">
                                {threshold}
                            </text>
                        </g>
                    );
                })}

                {/* Y-axis labels */}
                <text x={paddingX - 5} y={paddingTop + 4} textAnchor="end"
                    className="text-[9px]" fill="rgba(255,255,255,0.3)">15</text>
                <text x={paddingX - 5} y={paddingTop + chartH + 4} textAnchor="end"
                    className="text-[9px]" fill="rgba(255,255,255,0.3)">0</text>

                {/* Gradient fill under line */}
                {points.length > 1 && (
                    <>
                        <defs>
                            <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={getColor(points[points.length - 1].level)} stopOpacity="0.3" />
                                <stop offset="100%" stopColor={getColor(points[points.length - 1].level)} stopOpacity="0" />
                            </linearGradient>
                        </defs>
                        <path
                            d={`${linePath} L ${points[points.length - 1].x} ${paddingTop + chartH} L ${points[0].x} ${paddingTop + chartH} Z`}
                            fill="url(#riskGrad)"
                        />
                    </>
                )}

                {/* Line */}
                {points.length > 1 && (
                    <path d={linePath} fill="none"
                        stroke={getColor(points[points.length - 1].level)}
                        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                        style={{ filter: `drop-shadow(0 0 4px ${getColor(points[points.length - 1].level)}40)` }}
                    />
                )}

                {/* Data points */}
                {points.map((p, i) => (
                    <g key={i}>
                        <circle cx={p.x} cy={p.y} r="5" fill={getColor(p.level)} opacity="0.3" />
                        <circle cx={p.x} cy={p.y} r="3" fill={getColor(p.level)}
                            style={{ filter: `drop-shadow(0 0 3px ${getColor(p.level)})` }} />
                        {/* X-axis label */}
                        <text x={p.x} y={height - 5} textAnchor="middle"
                            className="text-[8px]" fill="rgba(255,255,255,0.25)">
                            #{i + 1}
                        </text>
                    </g>
                ))}
            </svg>

            {/* Legend */}
            <div className="flex justify-center gap-4 mt-2">
                {[['Low', '#10b981'], ['Moderate', '#f59e0b'], ['High', '#ef4444']].map(([label, color]) => (
                    <div key={label} className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                        <span className="text-[10px] text-white/30">{label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
