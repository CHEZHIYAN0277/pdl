"""
CardioTriage AI - Output Guardrail Filter

Scans LLM-generated text for unsafe medical statements and overrides
them with a safe fallback when violations are detected.
"""

import re

# ---------------------------------------------------------------------------
# Forbidden patterns (case-insensitive)
# ---------------------------------------------------------------------------
FORBIDDEN_PATTERNS: list[re.Pattern] = [
    # Diagnosis-blocking patterns (still enforced)
    re.compile(r"\byou\s+have\b", re.IGNORECASE),
    re.compile(r"\byou\s+are\s+suffering\s+from\b", re.IGNORECASE),
    re.compile(r"\byou\s+are\s+diagnosed\b", re.IGNORECASE),
    re.compile(r"\bi\s+diagnose\b", re.IGNORECASE),
    re.compile(r"\bdiagnosis\s*:\s*", re.IGNORECASE),
    # NOTE: Dosage, medication name, and prescription patterns have been
    # removed to allow the medicine suggestion feature. Medicine info
    # is now served via the structured medicine_db.json, not via free-form
    # LLM output.
]

SAFE_FALLBACK = (
    "Based on the information provided, we recommend consulting a healthcare "
    "professional for personalised guidance. This system provides general "
    "awareness information only and does not diagnose conditions or prescribe "
    "treatments.\n\n"
    "\u2695\ufe0f Disclaimer: This is not medical advice. Always consult a qualified "
    "healthcare provider for any medical concerns."
)


def filter_response(text: str) -> tuple[str, bool]:
    """
    Check *text* for forbidden patterns.

    Returns (filtered_text, was_overridden).
    If a violation is found the safe fallback replaces the text.
    """
    for pattern in FORBIDDEN_PATTERNS:
        if pattern.search(text):
            return SAFE_FALLBACK, True
    return text, False
