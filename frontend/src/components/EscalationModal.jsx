import React, { useEffect, useCallback } from 'react';

/**
 * EscalationModal – Full-screen emergency alert overlay
 * Props:
 *   isOpen   – boolean
 *   onClose  – function
 *   message  – string (escalation message)
 */
export default function EscalationModal({ isOpen, onClose, message }) {
    // Close on Escape key
    const handleKeyDown = useCallback(
        (e) => {
            if (e.key === 'Escape') onClose();
        },
        [onClose]
    );

    useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden';
        }
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [isOpen, handleKeyDown]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative w-full max-w-lg mx-4 animate-scale-in">
                <div className="relative overflow-hidden rounded-3xl border-2 border-red-500/50 bg-gradient-to-br from-red-950/90 via-red-900/80 to-cardio-950/90 backdrop-blur-xl shadow-2xl shadow-red-500/20">
                    {/* Animated glow border */}
                    <div className="absolute inset-0 rounded-3xl animate-glow pointer-events-none" />

                    {/* Top alert bar */}
                    <div className="bg-red-500/20 border-b border-red-500/30 px-6 py-3 flex items-center gap-3">
                        <span className="relative flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                        </span>
                        <span className="text-red-300 font-semibold text-sm uppercase tracking-wider">
                            Emergency Alert
                        </span>
                    </div>

                    {/* Content */}
                    <div className="p-8 text-center">
                        {/* Icon */}
                        <div className="text-6xl mb-4 animate-pulse-slow">🚨</div>

                        {/* Title */}
                        <h2 className="text-2xl font-bold text-red-400 mb-4">
                            High Risk Detected
                        </h2>

                        {/* Message */}
                        <div className="text-white/80 text-sm leading-relaxed mb-6 whitespace-pre-line">
                            {message || (
                                <>
                                    Based on the symptoms you described, this situation may require{' '}
                                    <strong className="text-red-300">immediate medical attention</strong>.
                                    <br /><br />
                                    ⚠️ Please call emergency services <strong className="text-white">(911 / 112)</strong>{' '}
                                    or go to the nearest emergency room right away.
                                </>
                            )}
                        </div>

                        {/* Emergency actions */}
                        <div className="flex flex-col gap-3 mb-6">
                            <a
                                href="tel:911"
                                className="flex items-center justify-center gap-2 px-6 py-3.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl transition-all duration-200 shadow-lg shadow-red-600/30 active:scale-95"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                </svg>
                                Call Emergency (911)
                            </a>
                        </div>

                        {/* Disclaimer */}
                        <p className="text-white/40 text-xs leading-relaxed">
                            ⚕️ This system does not replace a doctor. The information provided
                            is for general awareness only and should not be considered medical advice.
                        </p>
                    </div>

                    {/* Close button */}
                    <div className="border-t border-white/10 px-6 py-4">
                        <button
                            onClick={onClose}
                            className="w-full px-4 py-2.5 text-sm text-white/60 hover:text-white/90 hover:bg-white/5 rounded-xl transition-all duration-200"
                        >
                            I understand — Dismiss
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
