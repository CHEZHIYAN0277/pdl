import React, { useState, useRef, useEffect, useCallback } from 'react';

/**
 * ChatUI – Chat interface with explainability panel + voice input
 * Props:
 *   onTriageResult  – callback(result) when a triage response is received
 *   patientProfile  – patient profile object (sent with each triage request)
 *   onSymptomDetected – callback(symptoms[]) when symptoms are detected
 */
export default function ChatUI({ onTriageResult, patientProfile, onSymptomDetected }) {
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            content:
                'Welcome to CardioTriage AI. Describe your symptoms and I\'ll help assess your cardiac risk level.\n\n⚕️ *This is not a substitute for professional medical advice.*',
            timestamp: new Date(),
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [expandedId, setExpandedId] = useState(null);
    const [isListening, setIsListening] = useState(false);
    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);
    const recognitionRef = useRef(null);

    // Initialize speech recognition
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = true;
            recognition.lang = 'en-US';

            recognition.onresult = (event) => {
                let finalTranscript = '';
                let interimTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        finalTranscript += transcript;
                    } else {
                        interimTranscript += transcript;
                    }
                }
                setInput(finalTranscript || interimTranscript);
            };

            recognition.onend = () => {
                setIsListening(false);
            };

            recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                setIsListening(false);
            };

            recognitionRef.current = recognition;
        }
    }, []);

    const toggleVoiceInput = useCallback(() => {
        if (!recognitionRef.current) {
            alert('Your browser does not support voice input. Please use Chrome or Edge.');
            return;
        }

        if (isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        } else {
            setInput('');
            recognitionRef.current.start();
            setIsListening(true);
        }
    }, [isListening]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Allow external input injection (from body map)
    const setExternalInput = useCallback((text) => {
        setInput(text);
        inputRef.current?.focus();
    }, []);

    // Expose setExternalInput via ref-like pattern
    useEffect(() => {
        window.__cardioSetInput = setExternalInput;
        return () => { delete window.__cardioSetInput; };
    }, [setExternalInput]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const text = input.trim();
        if (!text || loading) return;

        // Stop listening if active
        if (isListening && recognitionRef.current) {
            recognitionRef.current.stop();
            setIsListening(false);
        }

        // Add user message
        const userMsg = { role: 'user', content: text, timestamp: new Date() };
        setMessages((prev) => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        try {
            const body = { message: text };
            if (patientProfile) {
                body.patient_profile = patientProfile;
            }

            const res = await fetch('/api/triage', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });

            if (!res.ok) throw new Error(`Server error: ${res.status}`);

            const data = await res.json();

            // Add assistant message with triage data
            const assistantMsg = {
                role: 'assistant',
                content: data.message,
                timestamp: new Date(),
                triageData: data,
            };
            setMessages((prev) => [...prev, assistantMsg]);

            // Notify parent about triage result
            if (onTriageResult) onTriageResult(data);
            if (onSymptomDetected && data.symptoms_detected) {
                onSymptomDetected(data.symptoms_detected);
            }
        } catch (err) {
            const errorMsg = {
                role: 'assistant',
                content:
                    '⚠️ Unable to connect to the triage service. Please ensure the backend server is running on port 8000.',
                timestamp: new Date(),
                isError: true,
            };
            setMessages((prev) => [...prev, errorMsg]);
        } finally {
            setLoading(false);
            inputRef.current?.focus();
        }
    };

    const toggleExplainability = (idx) => {
        setExpandedId(expandedId === idx ? null : idx);
    };

    return (
        <div className="flex flex-col h-full">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`animate-slide-up`}>
                        <MessageBubble
                            message={msg}
                            idx={idx}
                            expandedId={expandedId}
                            onToggleExplain={toggleExplainability}
                        />
                    </div>
                ))}

                {loading && <TypingIndicator />}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="border-t border-white/10 p-4">
                {/* Voice listening indicator */}
                {isListening && (
                    <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-cardio-500/10 border border-cardio-500/30 animate-fade-in">
                        <div className="voice-wave">
                            <span /><span /><span /><span /><span />
                        </div>
                        <span className="text-xs text-cardio-400 font-medium">Listening... Speak your symptoms</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="flex gap-3">
                    <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Describe your symptoms..."
                        disabled={loading}
                        className="flex-1 px-5 py-3.5 bg-white/5 border border-white/10 rounded-xl 
                       text-white placeholder-white/30 
                       focus:outline-none focus:border-cardio-500/50 focus:ring-1 focus:ring-cardio-500/25
                       transition-all duration-200
                       disabled:opacity-50"
                    />

                    {/* Voice button */}
                    <button
                        type="button"
                        onClick={toggleVoiceInput}
                        disabled={loading}
                        className={`px-3.5 py-3.5 rounded-xl transition-all duration-300 active:scale-95 disabled:opacity-40
                            ${isListening
                                ? 'bg-red-500/20 border border-red-500/40 text-red-400 voice-pulse-ring'
                                : 'bg-white/5 border border-white/10 text-white/50 hover:bg-white/10 hover:text-white/80'
                            }`}
                        title="Voice input"
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round"
                                d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                    </button>

                    {/* Submit button */}
                    <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        className="btn-primary flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <LoadingSpinner />
                        ) : (
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                        )}
                        <span className="hidden sm:inline">Assess</span>
                    </button>
                </form>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function MessageBubble({ message, idx, expandedId, onToggleExplain }) {
    const isUser = message.role === 'user';
    const triageData = message.triageData;
    const isExpanded = expandedId === idx;

    return (
        <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
            <div
                className={`max-w-[85%] lg:max-w-[70%] ${isUser
                        ? 'bg-gradient-to-br from-cardio-600 to-cardio-700 rounded-2xl rounded-br-md'
                        : message.isError
                            ? 'glass-card border-red-500/30 bg-red-500/5 rounded-2xl rounded-bl-md'
                            : 'glass-card rounded-2xl rounded-bl-md'
                    } px-5 py-3.5`}
            >
                {/* Role label */}
                <div className="flex items-center gap-2 mb-1.5">
                    {!isUser && (
                        <span className="text-[10px] font-semibold text-cardio-400 uppercase tracking-wider">
                            CardioTriage AI
                        </span>
                    )}
                    {triageData && (
                        <RiskBadgeInline level={triageData.risk_level} />
                    )}
                </div>

                {/* Content */}
                <div className="text-sm text-white/85 leading-relaxed whitespace-pre-line">
                    {message.content}
                </div>

                {/* Detected symptoms tags */}
                {triageData && triageData.symptoms_detected?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                        {triageData.symptoms_detected.map((s, i) => (
                            <span
                                key={i}
                                className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[11px] text-white/60"
                            >
                                {s}
                            </span>
                        ))}
                    </div>
                )}

                {/* Suggested medicines inline */}
                {triageData && triageData.suggested_conditions?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                        {triageData.suggested_conditions.map((c, i) => (
                            <span key={i}
                                className="inline-flex items-center px-2 py-0.5 rounded-md bg-violet-500/10 border border-violet-500/20 text-[11px] text-violet-300/70">
                                💊 {c}
                            </span>
                        ))}
                    </div>
                )}

                {/* Explainability toggle */}
                {triageData && triageData.risk_contributors?.length > 0 && (
                    <div className="mt-3">
                        <button
                            onClick={() => onToggleExplain(idx)}
                            className="flex items-center gap-1.5 text-xs text-cardio-400 hover:text-cardio-300 transition-colors"
                        >
                            <svg
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                            </svg>
                            {isExpanded ? 'Hide' : 'Why this risk?'}
                        </button>

                        {isExpanded && (
                            <div className="mt-2 animate-slide-up">
                                <ExplainabilityPanel data={triageData} />
                            </div>
                        )}
                    </div>
                )}

                {/* Timestamp */}
                <div className="mt-2 text-[10px] text-white/25">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
            </div>
        </div>
    );
}

function ExplainabilityPanel({ data }) {
    return (
        <div className="bg-white/5 rounded-xl p-4 border border-white/5 space-y-3">
            <h4 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">
                Risk Breakdown
            </h4>

            {/* Contributors table */}
            <div className="space-y-1.5">
                {data.risk_contributors.map((rc, i) => (
                    <div
                        key={i}
                        className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-white/[0.03]"
                    >
                        <div className="flex items-center gap-2">
                            {rc.red_flag && <span className="text-xs">🚩</span>}
                            <span className="text-sm text-white/70 capitalize">{rc.symptom}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            {/* Weight bar */}
                            <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                <div
                                    className={`h-full rounded-full ${rc.weight >= 4 ? 'bg-red-400' : rc.weight >= 3 ? 'bg-amber-400' : 'bg-emerald-400'
                                        }`}
                                    style={{ width: `${(rc.weight / 5) * 100}%` }}
                                />
                            </div>
                            <span className="text-xs text-white/40 tabular-nums w-6 text-right">
                                +{rc.weight}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Total */}
            <div className="flex justify-between items-center pt-2 border-t border-white/10">
                <span className="text-xs text-white/40">Total Score</span>
                <span className="text-sm font-bold text-white/80">{data.risk_score}</span>
            </div>

            {/* Red flag notice */}
            {data.red_flag && (
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 mt-2">
                    <span className="text-sm">🚩</span>
                    <span className="text-xs text-red-300/80 leading-relaxed">
                        One or more red-flag symptoms detected. Risk is automatically escalated regardless of total score.
                    </span>
                </div>
            )}
        </div>
    );
}

function RiskBadgeInline({ level }) {
    const cls =
        level === 'High'
            ? 'risk-badge-high'
            : level === 'Moderate'
                ? 'risk-badge-moderate'
                : 'risk-badge-low';
    return <span className={cls}>{level}</span>;
}

function TypingIndicator() {
    return (
        <div className="flex justify-start">
            <div className="glass-card px-5 py-3.5 rounded-2xl rounded-bl-md">
                <div className="flex gap-1.5">
                    <span className="w-2 h-2 bg-cardio-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 bg-cardio-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 bg-cardio-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
            </div>
        </div>
    );
}

function LoadingSpinner() {
    return (
        <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
    );
}
