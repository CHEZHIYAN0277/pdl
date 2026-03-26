import React, { useState } from 'react';

/**
 * MedicineSuggestions – Displays medicine suggestions for detected conditions
 * Props:
 *   conditions – array of { disease, medicines: [{ name, category, use, side_effects }] }
 *   disclaimer – string
 *   compact    – boolean (if true, render in inline/chat mode)
 */
export default function MedicineSuggestions({ conditions = [], disclaimer = '', compact = false }) {
    const [expandedDisease, setExpandedDisease] = useState(null);
    const [expandedMedicine, setExpandedMedicine] = useState(null);

    if (!conditions.length) return null;

    const toggleDisease = (name) => {
        setExpandedDisease(expandedDisease === name ? null : name);
        setExpandedMedicine(null);
    };

    const toggleMedicine = (key) => {
        setExpandedMedicine(expandedMedicine === key ? null : key);
    };

    return (
        <div className={`${compact ? '' : 'space-y-3'}`}>
            {/* Header */}
            {!compact && (
                <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">💊</span>
                    <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wider">
                        Medicine Suggestions
                    </h3>
                </div>
            )}

            {/* Conditions */}
            {conditions.map((condition) => (
                <div
                    key={condition.disease}
                    className="medicine-card overflow-hidden"
                >
                    {/* Condition header */}
                    <button
                        onClick={() => toggleDisease(condition.disease)}
                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors"
                    >
                        <div className="flex items-center gap-2">
                            <span className="text-sm">🫀</span>
                            <span className="text-sm font-semibold text-white/80">
                                {condition.disease}
                            </span>
                            <span className="medicine-badge">
                                {condition.medicines.length} medicines
                            </span>
                        </div>
                        <svg
                            className={`w-4 h-4 text-white/40 transition-transform duration-200 ${expandedDisease === condition.disease ? 'rotate-180' : ''
                                }`}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>

                    {/* Medicine list */}
                    {expandedDisease === condition.disease && (
                        <div className="px-4 pb-3 space-y-2 animate-slide-up">
                            {condition.medicines.map((med, i) => {
                                const medKey = `${condition.disease}-${med.name}`;
                                const isExpanded = expandedMedicine === medKey;

                                return (
                                    <div
                                        key={i}
                                        className="rounded-xl bg-white/[0.03] border border-white/5 overflow-hidden"
                                    >
                                        <button
                                            onClick={() => toggleMedicine(medKey)}
                                            className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-white/5 transition-colors"
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="text-xs">💊</span>
                                                <span className="text-sm font-medium text-white/80 truncate">
                                                    {med.name}
                                                </span>
                                            </div>
                                            <CategoryBadge category={med.category} />
                                        </button>

                                        {isExpanded && (
                                            <div className="px-3 pb-3 space-y-2 animate-slide-up border-t border-white/5">
                                                {/* Category */}
                                                <div className="pt-2">
                                                    <span className="text-[10px] text-white/40 uppercase tracking-wider">
                                                        Category
                                                    </span>
                                                    <p className="text-xs text-white/60 mt-0.5">
                                                        {med.category}
                                                    </p>
                                                </div>

                                                {/* Use */}
                                                <div>
                                                    <span className="text-[10px] text-white/40 uppercase tracking-wider">
                                                        Typical Use
                                                    </span>
                                                    <p className="text-xs text-white/70 mt-0.5">
                                                        {med.use}
                                                    </p>
                                                </div>

                                                {/* Side effects */}
                                                <div>
                                                    <span className="text-[10px] text-white/40 uppercase tracking-wider">
                                                        Common Side Effects
                                                    </span>
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {med.side_effects.map((effect, j) => (
                                                            <span
                                                                key={j}
                                                                className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-300/70"
                                                            >
                                                                {effect}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            ))}

            {/* Disclaimer */}
            {disclaimer && (
                <div className="disclaimer-banner">
                    <div className="flex gap-2">
                        <span className="text-sm shrink-0">⚠️</span>
                        <p className="text-[11px] text-amber-200/60 leading-relaxed">
                            {disclaimer}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function CategoryBadge({ category }) {
    // Color-code by category type
    const categoryLower = category.toLowerCase();

    let colorClass = 'bg-blue-500/15 text-blue-300/80 border-blue-500/20';

    if (categoryLower.includes('beta-blocker'))
        colorClass = 'bg-indigo-500/15 text-indigo-300/80 border-indigo-500/20';
    else if (categoryLower.includes('ace') || categoryLower.includes('arb'))
        colorClass = 'bg-violet-500/15 text-violet-300/80 border-violet-500/20';
    else if (categoryLower.includes('diuretic'))
        colorClass = 'bg-teal-500/15 text-teal-300/80 border-teal-500/20';
    else if (categoryLower.includes('statin'))
        colorClass = 'bg-emerald-500/15 text-emerald-300/80 border-emerald-500/20';
    else if (categoryLower.includes('anticoag') || categoryLower.includes('antiplatelet'))
        colorClass = 'bg-rose-500/15 text-rose-300/80 border-rose-500/20';
    else if (categoryLower.includes('nitrate'))
        colorClass = 'bg-amber-500/15 text-amber-300/80 border-amber-500/20';
    else if (categoryLower.includes('antiarrhythmic'))
        colorClass = 'bg-cyan-500/15 text-cyan-300/80 border-cyan-500/20';
    else if (categoryLower.includes('anti-inflammatory') || categoryLower.includes('nsaid'))
        colorClass = 'bg-orange-500/15 text-orange-300/80 border-orange-500/20';

    // Shorten the category for the badge
    const shortCategory = category.split('(')[0].trim();

    return (
        <span className={`px-2 py-0.5 rounded-md border text-[10px] font-medium whitespace-nowrap ${colorClass}`}>
            {shortCategory}
        </span>
    );
}
