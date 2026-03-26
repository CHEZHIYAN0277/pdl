import React, { useState, useEffect, useRef } from 'react';
import MedicineSuggestions from './MedicineSuggestions';

/**
 * DiseaseInput – Disease search with autocomplete + medicine display
 * Allows users to search for a disease and view associated medicines.
 */
export default function DiseaseInput() {
    const [query, setQuery] = useState('');
    const [allDiseases, setAllDiseases] = useState([]);
    const [suggestions, setSuggestions] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const inputRef = useRef(null);
    const dropdownRef = useRef(null);

    // Fetch all diseases on mount for autocomplete
    useEffect(() => {
        const fetchDiseases = async () => {
            try {
                const res = await fetch('/api/diseases');
                if (res.ok) {
                    const data = await res.json();
                    setAllDiseases(data.diseases || []);
                }
            } catch (err) {
                console.error('Failed to fetch diseases:', err);
            }
        };
        fetchDiseases();
    }, []);

    // Close dropdown on outside click
    useEffect(() => {
        const handleClick = (e) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target) &&
                inputRef.current &&
                !inputRef.current.contains(e.target)
            ) {
                setShowDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    // Filter suggestions
    useEffect(() => {
        if (!query.trim()) {
            setSuggestions(allDiseases);
        } else {
            const q = query.toLowerCase();
            setSuggestions(
                allDiseases.filter((d) => d.toLowerCase().includes(q))
            );
        }
    }, [query, allDiseases]);

    const handleSearch = async (diseaseName) => {
        const name = diseaseName || query.trim();
        if (!name) return;

        setShowDropdown(false);
        setLoading(true);
        setError('');
        setResult(null);

        try {
            const res = await fetch('/api/medicines', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ disease: name }),
            });

            if (!res.ok) throw new Error(`Server error: ${res.status}`);

            const data = await res.json();
            if (data.found) {
                setResult(data);
                setQuery(data.disease); // Use canonical name
            } else {
                setError(`No medicines found for "${name}". Try a different condition.`);
            }
        } catch (err) {
            setError('Unable to connect to the medicine service. Ensure the backend is running.');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        handleSearch();
    };

    const handleSelect = (disease) => {
        setQuery(disease);
        setShowDropdown(false);
        handleSearch(disease);
    };

    return (
        <div className="space-y-3">
            {/* Header */}
            <div className="flex items-center gap-2">
                <span className="text-lg">🔍</span>
                <h3 className="text-sm font-semibold text-white/70 uppercase tracking-wider">
                    Medicine Lookup
                </h3>
            </div>

            {/* Search form */}
            <form onSubmit={handleSubmit} className="relative">
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <input
                            ref={inputRef}
                            type="text"
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setShowDropdown(true);
                            }}
                            onFocus={() => setShowDropdown(true)}
                            placeholder="Enter a disease or condition..."
                            disabled={loading}
                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl 
                                text-sm text-white placeholder-white/30 
                                focus:outline-none focus:border-cardio-500/50 focus:ring-1 focus:ring-cardio-500/25
                                transition-all duration-200
                                disabled:opacity-50"
                        />

                        {/* Autocomplete dropdown */}
                        {showDropdown && suggestions.length > 0 && (
                            <div
                                ref={dropdownRef}
                                className="absolute z-50 w-full mt-1 py-1 bg-cardio-900/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl shadow-black/30 max-h-48 overflow-y-auto"
                            >
                                {suggestions.map((disease) => (
                                    <button
                                        key={disease}
                                        type="button"
                                        onClick={() => handleSelect(disease)}
                                        className="w-full px-4 py-2 text-left text-sm text-white/70 
                                            hover:bg-white/10 hover:text-white/90 transition-colors
                                            flex items-center gap-2"
                                    >
                                        <span className="text-xs">🫀</span>
                                        {disease}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading || !query.trim()}
                        className="px-4 py-2.5 bg-gradient-to-r from-violet-600 to-violet-500 
                            text-white text-sm font-semibold rounded-xl 
                            hover:from-violet-500 hover:to-violet-400 
                            transition-all duration-300 
                            shadow-lg shadow-violet-600/25
                            active:scale-95
                            disabled:opacity-40 disabled:cursor-not-allowed
                            flex items-center gap-1.5"
                    >
                        {loading ? (
                            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                        ) : (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        )}
                    </button>
                </div>
            </form>

            {/* Error message */}
            {error && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 animate-slide-up">
                    <span className="text-sm shrink-0">⚠️</span>
                    <p className="text-xs text-red-300/80">{error}</p>
                </div>
            )}

            {/* Results */}
            {result && (
                <div className="animate-slide-up">
                    <MedicineSuggestions
                        conditions={[{
                            disease: result.disease,
                            medicines: result.medicines,
                        }]}
                        disclaimer={result.disclaimer}
                    />
                </div>
            )}
        </div>
    );
}
