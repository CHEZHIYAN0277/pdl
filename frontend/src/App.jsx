import React, { useState, useCallback } from 'react';
import ChatUI from './components/ChatUI';
import RiskMeter from './components/RiskMeter';
import EscalationModal from './components/EscalationModal';
import MedicineSuggestions from './components/MedicineSuggestions';
import DiseaseInput from './components/DiseaseInput';
import RiskTimeline from './components/RiskTimeline';
import BodyMap from './components/BodyMap';
import PatientProfile from './components/PatientProfile';
import ReportExport from './components/ReportExport';

export default function App() {
    const [triageResult, setTriageResult] = useState(null);
    const [showEscalation, setShowEscalation] = useState(false);
    const [sidebarTab, setSidebarTab] = useState('triage');
    const [riskHistory, setRiskHistory] = useState([]);
    const [patientProfile, setPatientProfile] = useState({});
    const [activeSymptoms, setActiveSymptoms] = useState([]);

    const handleTriageResult = useCallback((data) => {
        setTriageResult(data);
        if (data.escalation) {
            setShowEscalation(true);
        }
        // Add to risk history
        setRiskHistory(prev => [...prev, {
            score: data.risk_score,
            level: data.risk_level,
            timestamp: new Date(),
            symptoms: data.symptoms_detected || [],
        }]);
        // Auto-switch to triage tab
        setSidebarTab('triage');
    }, []);

    const handleSymptomDetected = useCallback((symptoms) => {
        setActiveSymptoms(symptoms);
    }, []);

    const handleBodyMapSelect = useCallback((symptomText) => {
        if (window.__cardioSetInput) {
            window.__cardioSetInput(symptomText);
        }
    }, []);

    // Heartbeat speed based on risk level
    const heartbeatClass = !triageResult ? 'animate-heartbeat-calm'
        : triageResult.risk_level === 'High' ? 'animate-heartbeat-fast'
        : triageResult.risk_level === 'Moderate' ? 'animate-heartbeat-medium'
        : 'animate-heartbeat-calm';

    const heartGlow = !triageResult ? 'shadow-cardio-600/25'
        : triageResult.risk_level === 'High' ? 'shadow-red-500/40'
        : triageResult.risk_level === 'Moderate' ? 'shadow-amber-500/30'
        : 'shadow-emerald-500/25';

    return (
        <div className="min-h-screen flex flex-col">
            {/* Particle background */}
            <div className="particle-bg" aria-hidden="true">
                {[...Array(20)].map((_, i) => (
                    <div key={i} className="particle" style={{
                        left: `${Math.random() * 100}%`,
                        animationDelay: `${Math.random() * 20}s`,
                        animationDuration: `${15 + Math.random() * 20}s`,
                    }} />
                ))}
            </div>

            {/* Header */}
            <header className="border-b border-white/10 bg-cardio-950/80 backdrop-blur-xl sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        {/* Animated heartbeat logo */}
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br from-cardio-500 to-cardio-700 flex items-center justify-center shadow-lg ${heartGlow} ${heartbeatClass}`}>
                            <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-white tracking-tight">
                                CardioTriage <span className="text-cardio-400">AI</span>
                            </h1>
                            <p className="text-[11px] text-white/40 -mt-0.5">
                                Cardiac Symptom Triage & Medicine Assistant
                            </p>
                        </div>
                    </div>

                    {/* ECG line animation + status */}
                    <div className="flex items-center gap-3">
                        <div className="ecg-container hidden sm:block">
                            <svg viewBox="0 0 120 30" className="w-24 h-6">
                                <polyline
                                    className="ecg-line"
                                    points="0,15 20,15 25,15 30,5 35,25 40,10 45,15 60,15 65,15 70,5 75,25 80,10 85,15 100,15 105,15 110,5 115,25 120,15"
                                    fill="none"
                                    stroke={!triageResult ? '#6172f3' : triageResult.risk_level === 'High' ? '#ef4444' : triageResult.risk_level === 'Moderate' ? '#f59e0b' : '#10b981'}
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            <span className="text-xs text-white/40">System Active</span>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 flex max-w-7xl mx-auto w-full relative z-10">
                {/* Chat Panel */}
                <div className="flex-1 flex flex-col min-w-0">
                    <ChatUI
                        onTriageResult={handleTriageResult}
                        patientProfile={patientProfile}
                        onSymptomDetected={handleSymptomDetected}
                    />
                </div>

                {/* Sidebar */}
                <aside className="hidden lg:flex flex-col w-80 xl:w-96 border-l border-white/10 overflow-y-auto">
                    {/* Tab Switcher */}
                    <div className="flex border-b border-white/10 sticky top-0 bg-cardio-950/80 backdrop-blur-xl z-10">
                        {[
                            { id: 'triage', label: 'Triage', icon: '❤️', activeColor: 'cardio' },
                            { id: 'medicines', label: 'Medicines', icon: '💊', activeColor: 'violet' },
                            { id: 'bodymap', label: 'Body Map', icon: '🫁', activeColor: 'cyan' },
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setSidebarTab(tab.id)}
                                className={`flex-1 px-2 py-3 text-[10px] font-semibold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1
                                    ${sidebarTab === tab.id
                                        ? `text-${tab.activeColor}-400 border-b-2 border-${tab.activeColor}-400 bg-${tab.activeColor}-400/5`
                                        : 'text-white/40 hover:text-white/60 hover:bg-white/5'
                                    }`}
                            >
                                <span className="text-xs">{tab.icon}</span>
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Tab Content */}
                    <div className="p-4 space-y-4">
                        {sidebarTab === 'triage' && (
                            <>
                                {/* Patient Profile */}
                                <PatientProfile
                                    profile={patientProfile}
                                    onChange={setPatientProfile}
                                />

                                {/* Risk Meter */}
                                <RiskMeter
                                    score={triageResult?.risk_score ?? 0}
                                    riskLevel={triageResult?.risk_level ?? 'Low'}
                                    redFlag={triageResult?.red_flag ?? false}
                                />

                                {/* Risk Timeline */}
                                <RiskTimeline history={riskHistory} />

                                {/* Latest Assessment Summary */}
                                {triageResult && (
                                    <div className="glass-card p-5 animate-slide-up">
                                        <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wider mb-3">
                                            Latest Assessment
                                        </h3>
                                        <div className="space-y-3">
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs text-white/40">Risk Score</span>
                                                <span className="text-sm font-bold text-white/80">{triageResult.risk_score}</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs text-white/40">Risk Level</span>
                                                <span className={`text-sm font-semibold ${triageResult.risk_level === 'High' ? 'text-red-400' :
                                                    triageResult.risk_level === 'Moderate' ? 'text-amber-400' : 'text-emerald-400'
                                                    }`}>
                                                    {triageResult.risk_level}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs text-white/40">Red Flag</span>
                                                <span className="text-sm">
                                                    {triageResult.red_flag ? '🚩 Yes' : '✅ No'}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-xs text-white/40">Escalation</span>
                                                <span className="text-sm">
                                                    {triageResult.escalation ? '🚨 Yes' : '—'}
                                                </span>
                                            </div>
                                            {triageResult.symptoms_detected?.length > 0 && (
                                                <div className="pt-2 border-t border-white/5">
                                                    <span className="text-xs text-white/40 block mb-2">Detected Symptoms</span>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {triageResult.symptoms_detected.map((s, i) => (
                                                            <span key={i}
                                                                className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[11px] text-white/60 capitalize">
                                                                {s}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Auto-suggested medicines */}
                                {triageResult?.suggested_medicines?.length > 0 && (
                                    <div className="animate-slide-up">
                                        <MedicineSuggestions
                                            conditions={triageResult.suggested_medicines}
                                            disclaimer={triageResult.medicine_disclaimer}
                                        />
                                    </div>
                                )}

                                {/* Export Report */}
                                <ReportExport
                                    triageResult={triageResult}
                                    riskHistory={riskHistory}
                                    patientProfile={patientProfile}
                                />
                            </>
                        )}

                        {sidebarTab === 'medicines' && (
                            <DiseaseInput />
                        )}

                        {sidebarTab === 'bodymap' && (
                            <BodyMap
                                onSymptomSelect={handleBodyMapSelect}
                                activeSymptoms={activeSymptoms}
                            />
                        )}

                        {/* Disclaimer */}
                        <div className="glass-card p-4 bg-amber-500/5 border-amber-500/20">
                            <div className="flex gap-2">
                                <span className="text-sm shrink-0">⚕️</span>
                                <p className="text-[11px] text-white/40 leading-relaxed">
                                    This tool provides general health information only. It does not
                                    diagnose conditions, prescribe treatments, or replace
                                    professional medical advice. Always consult a qualified
                                    healthcare provider.
                                </p>
                            </div>
                        </div>
                    </div>
                </aside>
            </main>

            {/* Escalation Modal */}
            <EscalationModal
                isOpen={showEscalation}
                onClose={() => setShowEscalation(false)}
                message={triageResult?.message}
            />
        </div>
    );
}
