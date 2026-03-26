"""
CardioTriage AI - Medicine Lookup Engine

Loads the medicine database and provides disease-to-medicine lookup
with fuzzy matching and disease detection from free text.
"""

import json
from pathlib import Path
from difflib import SequenceMatcher

# ---------------------------------------------------------------------------
# Load medicine database
# ---------------------------------------------------------------------------
_MEDICINE_DB_PATH = Path(__file__).parent / "medicine_db.json"


def _load_medicine_db() -> list[dict]:
    with open(_MEDICINE_DB_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


MEDICINE_DB: list[dict] = _load_medicine_db()

# Build lookup structures
DISEASE_LOOKUP: dict[str, dict] = {}
for entry in MEDICINE_DB:
    key = entry["disease"].lower()
    DISEASE_LOOKUP[key] = entry
    for alias in entry.get("aliases", []):
        DISEASE_LOOKUP[alias.lower()] = entry


# ---------------------------------------------------------------------------
# Medicine disclaimer
# ---------------------------------------------------------------------------
MEDICINE_DISCLAIMER = (
    "\u26a0\ufe0f Disclaimer: These medicine suggestions are for general "
    "informational purposes only. They are NOT prescriptions and should NOT "
    "be taken without consulting a qualified healthcare professional. Dosages, "
    "contraindications, and suitability vary by individual. Always consult "
    "your doctor before starting any medication."
)


# ---------------------------------------------------------------------------
# Fuzzy matching helpers
# ---------------------------------------------------------------------------
def _similarity(a: str, b: str) -> float:
    """Return a similarity ratio between two strings (0.0 to 1.0)."""
    return SequenceMatcher(None, a.lower(), b.lower()).ratio()


def _best_match(query: str, threshold: float = 0.6) -> dict | None:
    """Find the best matching disease entry for a query string."""
    query_lower = query.lower().strip()

    # Exact match first
    if query_lower in DISEASE_LOOKUP:
        return DISEASE_LOOKUP[query_lower]

    # Substring match
    for key, entry in DISEASE_LOOKUP.items():
        if query_lower in key or key in query_lower:
            return entry

    # Fuzzy match
    best_score = 0.0
    best_entry = None
    for key, entry in DISEASE_LOOKUP.items():
        score = _similarity(query_lower, key)
        if score > best_score:
            best_score = score
            best_entry = entry

    if best_score >= threshold:
        return best_entry

    return None


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------
def lookup_medicines(disease_name: str) -> dict:
    """
    Look up medicines for a given disease/condition name.

    Returns dict with:
        found        - bool
        disease      - str (matched disease name)
        medicines    - list[dict] with name, category, use, side_effects
        disclaimer   - str
    """
    entry = _best_match(disease_name)

    if entry is None:
        return {
            "found": False,
            "disease": disease_name,
            "medicines": [],
            "disclaimer": MEDICINE_DISCLAIMER,
        }

    return {
        "found": True,
        "disease": entry["disease"],
        "medicines": entry["medicines"],
        "disclaimer": MEDICINE_DISCLAIMER,
    }


def get_all_diseases() -> list[str]:
    """Return a list of all known disease names (for autocomplete)."""
    return [entry["disease"] for entry in MEDICINE_DB]


def detect_diseases_from_symptoms(symptoms: list[str]) -> list[str]:
    """
    Given a list of extracted cardiac symptoms, infer which diseases/conditions
    they may be associated with. Returns a list of disease names.

    This is a simple heuristic mapping — NOT a diagnosis.
    """
    symptom_set = {s.lower() for s in symptoms}

    # Symptom-to-disease association map (heuristic, not diagnostic)
    SYMPTOM_DISEASE_MAP: dict[str, list[str]] = {
        "chest pain": ["Angina", "Heart Attack Recovery"],
        "crushing chest pressure": ["Heart Attack Recovery", "Angina"],
        "chest tightness": ["Angina", "Heart Attack Recovery"],
        "left arm pain": ["Heart Attack Recovery"],
        "jaw pain": ["Heart Attack Recovery"],
        "shortness of breath": ["Heart Failure", "Pulmonary Hypertension"],
        "difficulty breathing": ["Heart Failure", "Pulmonary Hypertension"],
        "sweating": ["Heart Attack Recovery"],
        "cold sweat": ["Heart Attack Recovery"],
        "syncope": ["Arrhythmia", "Cardiac Arrest Recovery"],
        "fainting": ["Arrhythmia", "Cardiac Arrest Recovery"],
        "loss of consciousness": ["Arrhythmia", "Cardiac Arrest Recovery"],
        "sudden dizziness": ["Arrhythmia", "Hypertension"],
        "heart racing": ["Arrhythmia", "Atrial Fibrillation"],
        "palpitations": ["Arrhythmia", "Atrial Fibrillation"],
        "irregular heartbeat": ["Arrhythmia", "Atrial Fibrillation"],
        "nausea": ["Heart Attack Recovery"],
        "fatigue": ["Heart Failure", "Cardiomyopathy"],
        "swollen ankles": ["Heart Failure", "Valve Disease"],
        "leg swelling": ["Heart Failure", "Deep Vein Thrombosis"],
        "edema": ["Heart Failure", "Valve Disease"],
        "back pain": ["Heart Attack Recovery"],
        "lightheadedness": ["Arrhythmia", "Hypertension"],
        "rapid pulse": ["Arrhythmia", "Atrial Fibrillation"],
        "slow heartbeat": ["Arrhythmia"],
        "coughing up blood": ["Pulmonary Hypertension"],
        "bluish skin": ["Heart Failure", "Pulmonary Hypertension"],
    }

    detected: list[str] = []
    for symptom in symptom_set:
        diseases = SYMPTOM_DISEASE_MAP.get(symptom, [])
        for d in diseases:
            if d not in detected:
                detected.append(d)

    return detected
