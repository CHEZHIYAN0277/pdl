import React, { useState } from 'react';

/**
 * BodyMap – Interactive SVG body silhouette with clickable symptom hotspots
 * Props:
 *   onSymptomSelect – callback(symptomText) when a region is clicked
 *   activeSymptoms  – array of currently detected symptom strings
 */

const BODY_REGIONS = [
    {
        id: 'head',
        label: 'Head',
        symptoms: ['sudden dizziness', 'lightheadedness'],
        path: 'M 95,18 C 82,18 72,28 72,42 C 72,56 82,68 95,68 C 108,68 118,56 118,42 C 118,28 108,18 95,18 Z',
        labelPos: { x: 140, y: 43 },
    },
    {
        id: 'jaw',
        label: 'Jaw',
        symptoms: ['jaw pain'],
        path: 'M 82,58 Q 95,78 108,58 Q 105,70 95,72 Q 85,70 82,58 Z',
        labelPos: { x: 140, y: 65 },
    },
    {
        id: 'chest',
        label: 'Chest',
        symptoms: ['chest pain', 'chest tightness', 'crushing chest pressure', 'palpitations', 'heart racing'],
        path: 'M 68,82 L 60,110 L 65,140 Q 95,150 125,140 L 130,110 L 122,82 Q 95,75 68,82 Z',
        labelPos: { x: 145, y: 112 },
    },
    {
        id: 'left-arm',
        label: 'Left Arm',
        symptoms: ['left arm pain'],
        path: 'M 60,85 L 48,90 L 32,130 L 25,170 L 20,195 L 32,198 L 42,170 L 50,140 L 58,110 Z',
        labelPos: { x: 5, y: 140 },
    },
    {
        id: 'right-arm',
        label: 'Right Arm',
        symptoms: ['shoulder pain'],
        path: 'M 130,85 L 142,90 L 158,130 L 165,170 L 170,195 L 158,198 L 148,170 L 140,140 L 132,110 Z',
        labelPos: { x: 155, y: 140 },
    },
    {
        id: 'abdomen',
        label: 'Abdomen',
        symptoms: ['nausea', 'vomiting'],
        path: 'M 68,142 Q 95,152 122,142 L 120,180 Q 95,188 70,180 Z',
        labelPos: { x: 145, y: 160 },
    },
    {
        id: 'back',
        label: 'Back',
        symptoms: ['back pain'],
        path: 'M 75,82 L 68,84 L 67,86 L 75,84 Q 95,78 115,84 L 123,86 L 122,84 L 115,82 Q 95,77 75,82 Z',
        labelPos: { x: 5, y: 85 },
    },
    {
        id: 'legs',
        label: 'Legs',
        symptoms: ['leg swelling', 'swollen ankles', 'edema'],
        path: 'M 72,182 L 68,220 L 65,260 L 62,290 L 75,292 L 80,260 L 85,230 L 95,210 L 105,230 L 110,260 L 115,292 L 128,290 L 125,260 L 122,220 L 118,182 Q 95,190 72,182 Z',
        labelPos: { x: 145, y: 240 },
    },
];

export default function BodyMap({ onSymptomSelect, activeSymptoms = [] }) {
    const [hoveredRegion, setHoveredRegion] = useState(null);

    const isRegionActive = (region) => {
        return region.symptoms.some(s =>
            activeSymptoms.some(a => a.toLowerCase() === s.toLowerCase())
        );
    };

    const getRegionColor = (region) => {
        const active = isRegionActive(region);
        const hovered = hoveredRegion === region.id;

        if (active) return { fill: 'rgba(239,68,68,0.35)', stroke: '#ef4444', strokeWidth: 1.5 };
        if (hovered) return { fill: 'rgba(97,114,243,0.3)', stroke: '#6172f3', strokeWidth: 1.5 };
        return { fill: 'rgba(255,255,255,0.06)', stroke: 'rgba(255,255,255,0.15)', strokeWidth: 0.8 };
    };

    const handleClick = (region) => {
        if (onSymptomSelect) {
            const symptomText = region.symptoms.join(', ');
            onSymptomSelect(`I have ${symptomText}`);
        }
    };

    return (
        <div className="glass-card p-4 animate-fade-in">
            <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wider mb-3 flex items-center gap-2">
                <span>🫁</span> Symptom Body Map
            </h3>
            <p className="text-[10px] text-white/30 mb-3">Click a body region to add symptoms</p>

            <div className="flex justify-center">
                <svg viewBox="0 0 190 310" className="w-48 h-auto" style={{ overflow: 'visible' }}>
                    {/* Body outline glow */}
                    <defs>
                        <filter id="bodyGlow">
                            <feGaussianBlur stdDeviation="2" result="blur" />
                            <feMerge>
                                <feMergeNode in="blur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    {/* Neck */}
                    <rect x="88" y="66" width="14" height="16" rx="4"
                        fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.1)" strokeWidth="0.5" />

                    {/* Regions */}
                    {BODY_REGIONS.map((region) => {
                        const colors = getRegionColor(region);
                        const active = isRegionActive(region);

                        return (
                            <g key={region.id}
                                onMouseEnter={() => setHoveredRegion(region.id)}
                                onMouseLeave={() => setHoveredRegion(null)}
                                onClick={() => handleClick(region)}
                                style={{ cursor: 'pointer' }}
                            >
                                <path
                                    d={region.path}
                                    fill={colors.fill}
                                    stroke={colors.stroke}
                                    strokeWidth={colors.strokeWidth}
                                    strokeLinejoin="round"
                                    style={{
                                        transition: 'all 0.2s ease',
                                        filter: active ? 'drop-shadow(0 0 6px rgba(239,68,68,0.4))' : 'none',
                                    }}
                                />
                                {/* Label */}
                                {(hoveredRegion === region.id || active) && (
                                    <text
                                        x={region.labelPos.x}
                                        y={region.labelPos.y}
                                        className="text-[8px] font-medium"
                                        fill={active ? '#ef4444' : '#8098f9'}
                                        style={{ pointerEvents: 'none' }}
                                    >
                                        {region.label}
                                    </text>
                                )}
                                {/* Pulse on active */}
                                {active && (
                                    <circle
                                        cx={region.labelPos.x < 95 ? 50 : 95}
                                        cy={region.labelPos.y}
                                        r="4"
                                        fill="none"
                                        stroke="#ef4444"
                                        strokeWidth="1"
                                        opacity="0.6"
                                    >
                                        <animate attributeName="r" from="4" to="10" dur="1.5s" repeatCount="indefinite" />
                                        <animate attributeName="opacity" from="0.6" to="0" dur="1.5s" repeatCount="indefinite" />
                                    </circle>
                                )}
                            </g>
                        );
                    })}
                </svg>
            </div>

            {/* Active regions list */}
            {activeSymptoms.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/5">
                    <span className="text-[10px] text-white/40 uppercase tracking-wider">Active Regions</span>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                        {BODY_REGIONS.filter(r => isRegionActive(r)).map(r => (
                            <span key={r.id} className="px-2 py-0.5 rounded-md bg-red-500/15 border border-red-500/25 text-[10px] text-red-300/80">
                                {r.label}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
