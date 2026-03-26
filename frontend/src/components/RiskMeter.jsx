import React, { useMemo } from 'react';

/**
 * RiskMeter – Animated gauge showing cardiac risk level
 * Props:
 *   score      – numeric risk score
 *   riskLevel  – "Low" | "Moderate" | "High"
 *   redFlag    – boolean
 */
export default function RiskMeter({ score = 0, riskLevel = 'Low', redFlag = false }) {
    const config = useMemo(() => {
        switch (riskLevel) {
            case 'High':
                return {
                    color: '#ef4444',
                    glow: 'rgba(239,68,68,0.4)',
                    gradient: 'from-red-500 to-rose-600',
                    bg: 'bg-red-500/10',
                    border: 'border-red-500/30',
                    label: 'HIGH RISK',
                    icon: '🚨',
                };
            case 'Moderate':
                return {
                    color: '#f59e0b',
                    glow: 'rgba(245,158,11,0.4)',
                    gradient: 'from-amber-500 to-orange-500',
                    bg: 'bg-amber-500/10',
                    border: 'border-amber-500/30',
                    label: 'MODERATE',
                    icon: '⚠️',
                };
            default:
                return {
                    color: '#10b981',
                    glow: 'rgba(16,185,129,0.4)',
                    gradient: 'from-emerald-500 to-teal-500',
                    bg: 'bg-emerald-500/10',
                    border: 'border-emerald-500/30',
                    label: 'LOW RISK',
                    icon: '✅',
                };
        }
    }, [riskLevel]);

    // SVG arc for the gauge (semi-circle)
    const maxScore = 15;
    const normalised = Math.min(score / maxScore, 1);
    const radius = 70;
    const circumference = Math.PI * radius; // half circle
    const offset = circumference * (1 - normalised);

    return (
        <div className={`glass-card p-6 ${config.bg} ${config.border} border animate-fade-in`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wider">
                    Risk Assessment
                </h3>
                {redFlag && (
                    <span className="risk-badge-high animate-pulse">
                        🚩 Red Flag
                    </span>
                )}
            </div>

            {/* Gauge */}
            <div className="flex flex-col items-center">
                <div className="relative w-44 h-24 mb-3">
                    <svg
                        viewBox="0 0 160 85"
                        className="w-full h-full"
                        style={{ filter: `drop-shadow(0 0 8px ${config.glow})` }}
                    >
                        {/* Background arc */}
                        <path
                            d="M 10 80 A 70 70 0 0 1 150 80"
                            fill="none"
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth="12"
                            strokeLinecap="round"
                        />
                        {/* Active arc */}
                        <path
                            d="M 10 80 A 70 70 0 0 1 150 80"
                            fill="none"
                            stroke={config.color}
                            strokeWidth="12"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                            style={{
                                transition: 'stroke-dashoffset 1s ease-out, stroke 0.5s ease',
                            }}
                        />
                    </svg>
                    {/* Center score */}
                    <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
                        <span
                            className="text-3xl font-bold tabular-nums"
                            style={{ color: config.color, transition: 'color 0.5s ease' }}
                        >
                            {score}
                        </span>
                    </div>
                </div>

                {/* Label */}
                <div
                    className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-widest bg-gradient-to-r ${config.gradient} bg-clip-text text-transparent`}
                >
                    <span>{config.icon}</span>
                    <span>{config.label}</span>
                </div>

                {/* Score scale */}
                <div className="flex justify-between w-full mt-3 px-2">
                    <span className="text-[10px] text-emerald-400/60 font-medium">0</span>
                    <span className="text-[10px] text-amber-400/60 font-medium">3</span>
                    <span className="text-[10px] text-amber-400/60 font-medium">7</span>
                    <span className="text-[10px] text-red-400/60 font-medium">15</span>
                </div>
                <div className="w-full h-1.5 rounded-full mt-1 overflow-hidden bg-white/5">
                    <div className="flex h-full">
                        <div className="h-full bg-emerald-500/40" style={{ width: '20%' }} />
                        <div className="h-full bg-amber-500/40" style={{ width: '27%' }} />
                        <div className="h-full bg-red-500/40" style={{ width: '53%' }} />
                    </div>
                </div>
            </div>
        </div>
    );
}
