"""
CardioTriage AI - Rule-Based Risk Scoring Engine

Calculates cardiac risk score from extracted symptoms.
Implements red-flag override logic for emergency escalation.
"""

import json
from pathlib import Path
from typing import Any

# ---------------------------------------------------------------------------
# Load symptom database
# ---------------------------------------------------------------------------
_SYMPTOM_DB_PATH = Path(__file__).parent / "symptom_db.json"


def _load_symptom_db() -> list[dict]:
    with open(_SYMPTOM_DB_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


SYMPTOM_DB: list[dict] = _load_symptom_db()
SYMPTOM_LOOKUP: dict[str, dict] = {s["symptom"].lower(): s for s in SYMPTOM_DB}


def calculate_risk(extracted_symptoms: list[str]) -> dict[str, Any]:
    """
    Given a list of symptom strings, compute a structured risk assessment.

    Returns dict with:
        score              - int, sum of matched symptom weights
        risk_level         - "Low" | "Moderate" | "High"
        red_flag_triggered - bool
        risk_contributors  - list[dict] with symptom, weight, red_flag
        escalation         - bool (True when immediate attention needed)
    """
    score = 0
    red_flag_triggered = False
    risk_contributors: list[dict] = []

    for symptom in extracted_symptoms:
        key = symptom.strip().lower()
        if key in SYMPTOM_LOOKUP:
            entry = SYMPTOM_LOOKUP[key]
            score += entry["weight"]
            if entry["red_flag"]:
                red_flag_triggered = True
            risk_contributors.append({
                "symptom": entry["symptom"],
                "weight": entry["weight"],
                "red_flag": entry["red_flag"],
            })

    # Determine risk tier
    if score >= 7:
        risk_level = "High"
    elif score >= 3:
        risk_level = "Moderate"
    else:
        risk_level = "Low"

    # Red-flag override: any red-flag symptom forces escalation
    escalation = risk_level == "High" or red_flag_triggered

    return {
        "score": score,
        "risk_level": risk_level,
        "red_flag_triggered": red_flag_triggered,
        "risk_contributors": risk_contributors,
        "escalation": escalation,
    }


# ---------------------------------------------------------------------------
# Demographic Risk Adjustment
# ---------------------------------------------------------------------------
def apply_demographic_adjustment(
    base_score: int,
    risk_contributors: list[dict],
    profile: dict | None,
) -> tuple[int, list[dict]]:
    """
    Adjust risk score based on patient demographics.

    Returns (adjusted_score, updated_contributors).
    """
    if not profile:
        return base_score, risk_contributors

    adjusted = base_score
    extra_contributors = list(risk_contributors)

    age = profile.get("age")
    gender = (profile.get("gender") or "").lower()

    # Age + gender risk
    if age and isinstance(age, (int, float)):
        if (gender == "male" and age > 45) or (gender == "female" and age > 55):
            adjusted += 1
            extra_contributors.append(
                {"symptom": f"Age/Gender risk ({gender}, {int(age)}y)",
                 "weight": 1, "red_flag": False}
            )

    # Smoking
    if profile.get("smoker"):
        adjusted += 1
        extra_contributors.append(
            {"symptom": "Smoker", "weight": 1, "red_flag": False}
        )

    # Diabetes
    if profile.get("diabetes"):
        adjusted += 1
        extra_contributors.append(
            {"symptom": "Diabetes", "weight": 1, "red_flag": False}
        )

    # Family history
    if profile.get("family_history"):
        adjusted += 1
        extra_contributors.append(
            {"symptom": "Family history of heart disease",
             "weight": 1, "red_flag": False}
        )

    # Previous cardiac event
    if profile.get("previous_cardiac_event"):
        adjusted += 2
        extra_contributors.append(
            {"symptom": "Previous cardiac event",
             "weight": 2, "red_flag": False}
        )

    return adjusted, extra_contributors


# ---------------------------------------------------------------------------
# Emergency escalation message
# ---------------------------------------------------------------------------
ESCALATION_MESSAGE = (
    "\U0001f6a8 High Risk Detected\n\n"
    "Based on the symptoms you described, this situation may require "
    "immediate medical attention.\n\n"
    "\u26a0\ufe0f  Please call emergency services (911 / 112) or go to the nearest "
    "emergency room right away.\n\n"
    "This system does not replace a doctor. The information provided is for "
    "general awareness only and should not be considered medical advice."
)
