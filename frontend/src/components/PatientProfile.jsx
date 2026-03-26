import React, { useState } from 'react';

/**
 * PatientProfile – Collapsible form for patient demographics
 * Props:
 *   profile   – current profile object
 *   onChange  – callback(updatedProfile)
 */
export default function PatientProfile({ profile = {}, onChange }) {
    const [isOpen, setIsOpen] = useState(false);

    const update = (key, value) => {
        if (onChange) {
            onChange({ ...profile, [key]: value });
        }
    };

    const filledCount = [
        profile.age,
        profile.gender,
        profile.smoker,
        profile.diabetes,
        profile.family_history,
        profile.previous_cardiac_event,
    ].filter(Boolean).length;

    return (
        <div className="glass-card overflow-hidden animate-fade-in">
            {/* Header toggle */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/5 transition-colors"
            >
                <div className="flex items-center gap-2">
                    <span className="text-sm">👤</span>
                    <span className="text-sm font-semibold text-white/70 uppercase tracking-wider">
                        Patient Profile
                    </span>
                    {filledCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-cardio-500/20 text-[10px] text-cardio-400 font-bold">
                            {filledCount}
                        </span>
                    )}
                </div>
                <svg
                    className={`w-4 h-4 text-white/40 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {/* Form */}
            {isOpen && (
                <div className="px-4 pb-4 space-y-3 animate-slide-up border-t border-white/5">
                    {/* Age */}
                    <div className="pt-3">
                        <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-1">
                            Age
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="120"
                            value={profile.age || ''}
                            onChange={(e) => update('age', e.target.value ? parseInt(e.target.value) : null)}
                            placeholder="e.g. 55"
                            className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg 
                                text-sm text-white placeholder-white/20 
                                focus:outline-none focus:border-cardio-500/50 focus:ring-1 focus:ring-cardio-500/25
                                transition-all duration-200"
                        />
                    </div>

                    {/* Gender */}
                    <div>
                        <label className="text-[10px] text-white/40 uppercase tracking-wider block mb-1">
                            Gender
                        </label>
                        <div className="flex gap-2">
                            {['Male', 'Female', 'Other'].map((g) => (
                                <button
                                    key={g}
                                    onClick={() => update('gender', g.toLowerCase())}
                                    className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200
                                        ${profile.gender === g.toLowerCase()
                                            ? 'bg-cardio-600/30 border border-cardio-500/50 text-cardio-300'
                                            : 'bg-white/5 border border-white/10 text-white/50 hover:bg-white/10'
                                        }`}
                                >
                                    {g}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Toggle switches */}
                    <div className="space-y-2 pt-1">
                        <ToggleSwitch
                            label="🚬 Smoker"
                            checked={profile.smoker || false}
                            onChange={(v) => update('smoker', v)}
                        />
                        <ToggleSwitch
                            label="💉 Diabetes"
                            checked={profile.diabetes || false}
                            onChange={(v) => update('diabetes', v)}
                        />
                        <ToggleSwitch
                            label="🧬 Family history of heart disease"
                            checked={profile.family_history || false}
                            onChange={(v) => update('family_history', v)}
                        />
                        <ToggleSwitch
                            label="❤️‍🩹 Previous cardiac event"
                            checked={profile.previous_cardiac_event || false}
                            onChange={(v) => update('previous_cardiac_event', v)}
                        />
                    </div>

                    {/* Info */}
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-cardio-500/5 border border-cardio-500/15 mt-1">
                        <span className="text-xs shrink-0">ℹ️</span>
                        <span className="text-[10px] text-cardio-300/60 leading-relaxed">
                            Profile data adjusts your risk score contextually. This is not stored or shared.
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}

function ToggleSwitch({ label, checked, onChange }) {
    return (
        <button
            onClick={() => onChange(!checked)}
            className="w-full flex items-center justify-between py-2 px-3 rounded-lg bg-white/[0.02] hover:bg-white/5 transition-colors"
        >
            <span className="text-xs text-white/60">{label}</span>
            <div className={`relative w-9 h-5 rounded-full transition-colors duration-200
                ${checked ? 'bg-cardio-600' : 'bg-white/10'}`}
            >
                <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200
                    ${checked ? 'translate-x-4' : 'translate-x-0.5'}`}
                />
            </div>
        </button>
    );
}
