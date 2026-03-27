
"""
CardioTriage AI - FastAPI Main Application

Pipeline: Input -> Symptom Extraction -> Risk Scoring -> Red Flag Check
          -> [High risk: escalation] | [Low/Moderate: RAG -> LLM -> Guardrails]
          -> Structured JSON Response
"""

import json
import os
import re
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

from risk_engine import calculate_risk, apply_demographic_adjustment, ESCALATION_MESSAGE, SYMPTOM_LOOKUP
from rag_service import retrieve_context
from guardrails import filter_response
from medicine_engine import (
    lookup_medicines,
    get_all_diseases,
    detect_diseases_from_symptoms,
    MEDICINE_DISCLAIMER,
)

# ---------------------------------------------------------------------------
# OpenAI (optional - mock if no key)
# ---------------------------------------------------------------------------
load_dotenv()
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
USE_LLM = bool(OPENAI_API_KEY)

_openai_client = None
if USE_LLM:
    from openai import OpenAI
    _openai_client = OpenAI(api_key=OPENAI_API_KEY)


# ---------------------------------------------------------------------------
# Lifespan
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    # RAG collection is seeded on import of rag.py
    print("CardioTriage AI backend ready.")
    print(f"LLM mode: {'OpenAI' if USE_LLM else 'Mock (no API key)'}")
    yield


app = FastAPI(
    title="CardioTriage AI",
    description="LLM-Augmented Cardiac Symptom Triage Assistant",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request / Response models
# ---------------------------------------------------------------------------
class PatientProfile(BaseModel):
    age: int | None = None
    gender: str | None = None
    smoker: bool = False
    diabetes: bool = False
    family_history: bool = False
    previous_cardiac_event: bool = False


class TriageRequest(BaseModel):
    message: str
    patient_profile: PatientProfile | None = None


class MedicineRequest(BaseModel):
    disease: str


class RiskContributor(BaseModel):
    symptom: str
    weight: int
    red_flag: bool


class MedicineInfo(BaseModel):
    name: str
    category: str
    use: str
    side_effects: list[str]


class DiseaseMedicines(BaseModel):
    disease: str
    medicines: list[MedicineInfo]


class MedicineResponse(BaseModel):
    found: bool
    disease: str
    medicines: list[MedicineInfo]
    disclaimer: str


class TriageResponse(BaseModel):
    risk_score: int
    risk_level: str
    red_flag: bool
    symptoms_detected: list[str]
    risk_contributors: list[RiskContributor]
    escalation: bool
    message: str
    suggested_conditions: list[str] = []
    suggested_medicines: list[DiseaseMedicines] = []
    medicine_disclaimer: str = ""


# ---------------------------------------------------------------------------
# Symptom Extraction
# ---------------------------------------------------------------------------
EXTRACTION_SYSTEM_PROMPT = """You are a medical symptom extraction system.
Given user input, extract ONLY cardiac-related symptoms that match this list:
{symptom_list}

Rules:
- Return a JSON array of symptom strings, nothing else
- Only include symptoms explicitly mentioned or clearly implied
- Use exact symptom names from the list above
- Do NOT add explanations
- Do NOT add symptoms not mentioned
- Return [] if no symptoms are found

Example input: "My chest hurts and I feel dizzy"
Example output: ["chest pain", "sudden dizziness"]"""


def _extract_symptoms_llm(user_input: str) -> list[str]:
    """Use OpenAI to extract symptoms from user input."""
    symptom_list = ", ".join(sorted(SYMPTOM_LOOKUP.keys()))
    try:
        response = _openai_client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {
                    "role": "system",
                    "content": EXTRACTION_SYSTEM_PROMPT.format(
                        symptom_list=symptom_list
                    ),
                },
                {"role": "user", "content": user_input},
            ],
            temperature=0.0,
            max_tokens=300,
        )
        text = response.choices[0].message.content.strip()
        # Parse JSON array from response
        symptoms = json.loads(text)
        if isinstance(symptoms, list):
            return [s.lower().strip() for s in symptoms if isinstance(s, str)]
    except Exception as e:
        print(f"LLM extraction error: {e}")
    return _extract_symptoms_mock(user_input)


def _extract_symptoms_mock(user_input: str) -> list[str]:
    """Keyword-matching fallback when no LLM is available."""
    text = user_input.lower()
    found: list[str] = []

    # Alias mappings for natural language
    aliases: dict[str, str] = {
        "chest hurts": "chest pain",
        "chest is hurting": "chest pain",
        "pain in my chest": "chest pain",
        "pain in chest": "chest pain",
        "my chest hurts": "chest pain",
        "arm hurts": "left arm pain",
        "arm pain": "left arm pain",
        "left arm hurts": "left arm pain",
        "pain in my arm": "left arm pain",
        "pain in my left arm": "left arm pain",
        "can't breathe": "shortness of breath",
        "cannot breathe": "shortness of breath",
        "hard to breathe": "difficulty breathing",
        "trouble breathing": "difficulty breathing",
        "struggling to breathe": "difficulty breathing",
        "breath is short": "shortness of breath",
        "out of breath": "shortness of breath",
        "dizzy": "sudden dizziness",
        "feel dizzy": "sudden dizziness",
        "feeling dizzy": "sudden dizziness",
        "fainted": "fainting",
        "passed out": "fainting",
        "lost consciousness": "loss of consciousness",
        "blacked out": "loss of consciousness",
        "heart is racing": "heart racing",
        "heart has been racing": "heart racing",
        "heart was racing": "heart racing",
        "heart beats fast": "heart racing",
        "heart pounding": "heart racing",
        "fast heartbeat": "rapid pulse",
        "fast heart rate": "rapid pulse",
        "heart skipping": "palpitations",
        "heart fluttering": "palpitations",
        "feel nauseous": "nausea",
        "feeling nauseous": "nausea",
        "feel sick": "nausea",
        "throwing up": "vomiting",
        "feel tired": "fatigue",
        "feeling tired": "fatigue",
        "exhausted": "fatigue",
        "feel weak": "fatigue",
        "feeling weak": "fatigue",
        "slightly tired": "mild tiredness",
        "a bit tired": "mild tiredness",
        "little tired": "mild tiredness",
        "mildly tired": "mild tiredness",
        "swollen legs": "leg swelling",
        "legs are swelling": "leg swelling",
        "legs swelling": "leg swelling",
        "swollen feet": "swollen ankles",
        "ankles swollen": "swollen ankles",
        "feet swollen": "swollen ankles",
        "cold sweat": "cold sweat",
        "cold sweats": "cold sweat",
        "profuse sweating": "sweating",
        "sweating a lot": "sweating",
        "sweating profusely": "sweating",
        "coughing blood": "coughing up blood",
        "cough blood": "coughing up blood",
        "skin turning blue": "bluish skin",
        "skin is turning blue": "bluish skin",
        "blue skin": "bluish skin",
        "blue lips": "bluish skin",
        "jaw hurts": "jaw pain",
        "pain in jaw": "jaw pain",
        "pain in my jaw": "jaw pain",
        "shoulder hurts": "shoulder pain",
        "pain in shoulder": "shoulder pain",
        "back hurts": "back pain",
        "pain in back": "back pain",
        "pain in my back": "back pain",
        "light headed": "lightheadedness",
        "light-headed": "lightheadedness",
        "lightheaded": "lightheadedness",
        "slow heart": "slow heartbeat",
        "slow pulse": "slow heartbeat",
        "irregular heart": "irregular heartbeat",
        "heart is irregular": "irregular heartbeat",
    }

    # Check aliases first (longer phrases first for greedy matching)
    for alias in sorted(aliases.keys(), key=len, reverse=True):
        if alias in text:
            mapped = aliases[alias]
            if mapped not in found:
                found.append(mapped)

    # Direct symptom name matching
    for symptom_name in sorted(SYMPTOM_LOOKUP.keys(), key=len, reverse=True):
        if symptom_name in text and symptom_name not in found:
            found.append(symptom_name)

    return found


def extract_symptoms(user_input: str) -> list[str]:
    """Extract symptoms via LLM or fallback to keyword matching."""
    if USE_LLM:
        return _extract_symptoms_llm(user_input)
    return _extract_symptoms_mock(user_input)


# ---------------------------------------------------------------------------
# LLM Response Generation (for low/moderate risk)
# ---------------------------------------------------------------------------
GUIDANCE_SYSTEM_PROMPT = """You are a cardiac health information assistant.

STRICT RULES:
- Do NOT diagnose any condition
- Do NOT prescribe any medication or dosage
- Do NOT say "you have" or "you are suffering from"
- Do NOT make definitive medical claims
- Provide ONLY general health guidance and next steps
- ALWAYS recommend consulting a healthcare professional
- Use ONLY the provided context to inform your response
- ALWAYS include a disclaimer that this is not medical advice

Based on the context below, provide helpful general guidance about the user's symptoms.

CONTEXT:
{context}

Remember: You are providing general information only, NOT medical advice."""


def _generate_llm_response(user_input: str, context_chunks: list[dict]) -> str:
    """Generate guidance using OpenAI with RAG context."""
    context_text = "\n\n".join(
        f"[{c['title']}]\n{c['content']}" for c in context_chunks
    )
    try:
        response = _openai_client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {
                    "role": "system",
                    "content": GUIDANCE_SYSTEM_PROMPT.format(context=context_text),
                },
                {"role": "user", "content": user_input},
            ],
            temperature=0.3,
            max_tokens=500,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        print(f"LLM generation error: {e}")
        return _generate_mock_response(context_chunks)


def _generate_mock_response(
    context_chunks: list[dict], risk_level: str = "Low"
) -> str:
    """Template-based response when no LLM key is available."""
    guidance_parts = []

    if context_chunks:
        guidance_parts.append(
            "Based on available health information, here is some general guidance:\n"
        )
        for chunk in context_chunks[:2]:
            # Take first two sentences from each chunk
            sentences = chunk["content"].split(". ")
            summary = ". ".join(sentences[:2]) + "."
            guidance_parts.append(f"\u2022 {chunk['title']}: {summary}\n")
    else:
        guidance_parts.append(
            "Your described symptoms appear to be of "
            f"{risk_level.lower()} concern based on our assessment.\n"
        )

    guidance_parts.append(
        "\n\U0001f4cb Recommended next steps:\n"
        "\u2022 Monitor your symptoms and note any changes\n"
        "\u2022 Schedule an appointment with your healthcare provider\n"
        "\u2022 If symptoms worsen or new symptoms appear, seek immediate medical attention\n"
    )

    guidance_parts.append(
        "\n\u26a0\ufe0f Disclaimer: This information is for general awareness only "
        "and does not constitute medical advice. Always consult a qualified "
        "healthcare professional for personalised medical guidance."
    )

    return "".join(guidance_parts)


# ---------------------------------------------------------------------------
# Main Triage Endpoint
# ---------------------------------------------------------------------------
@app.post("/api/triage", response_model=TriageResponse)
async def triage(request: TriageRequest):
    user_input = request.message.strip()

    # Step 1: Extract symptoms
    symptoms = extract_symptoms(user_input)

    # Step 2: Calculate risk
    risk_result = calculate_risk(symptoms)

    # Step 2.5: Apply demographic adjustment if profile provided
    profile_dict = request.patient_profile.model_dump() if request.patient_profile else None
    adjusted_score, adjusted_contributors = apply_demographic_adjustment(
        risk_result["score"], risk_result["risk_contributors"], profile_dict
    )
    # Re-determine risk level with adjusted score (full re-evaluation)
    if adjusted_score >= 7:
        risk_result["risk_level"] = "High"
    elif adjusted_score >= 3:
        risk_result["risk_level"] = "Moderate"
    else:
        risk_result["risk_level"] = "Low"
    risk_result["score"] = adjusted_score
    risk_result["risk_contributors"] = adjusted_contributors
    risk_result["escalation"] = risk_result["risk_level"] == "High" or risk_result["red_flag_triggered"]

    # Step 3: Determine response
    if risk_result["escalation"]:
        # HIGH RISK / RED FLAG -> immediate escalation, NO LLM call
        message = ESCALATION_MESSAGE
    else:
        # LOW / MODERATE -> RAG retrieval + LLM (or mock)
        context_chunks = retrieve_context(user_input, top_k=3)

        if USE_LLM:
            raw_response = _generate_llm_response(user_input, context_chunks)
        else:
            raw_response = _generate_mock_response(
                context_chunks, risk_result["risk_level"]
            )

        # Step 4: Guardrail filter
        message, was_filtered = filter_response(raw_response)
        if was_filtered:
            print("Guardrail triggered - response was overridden.")

    # Step 5: Auto-suggest medicines based on detected symptoms
    suggested_conditions: list[str] = []
    suggested_medicines: list[DiseaseMedicines] = []
    if symptoms:
        detected_diseases = detect_diseases_from_symptoms(symptoms)
        for disease_name in detected_diseases[:3]:  # Limit to top 3 conditions
            result = lookup_medicines(disease_name)
            if result["found"]:
                suggested_conditions.append(result["disease"])
                suggested_medicines.append(
                    DiseaseMedicines(
                        disease=result["disease"],
                        medicines=[MedicineInfo(**m) for m in result["medicines"]],
                    )
                )

    return TriageResponse(
        risk_score=risk_result["score"],
        risk_level=risk_result["risk_level"],
        red_flag=risk_result["red_flag_triggered"],
        symptoms_detected=symptoms,
        risk_contributors=[
            RiskContributor(**rc) for rc in risk_result["risk_contributors"]
        ],
        escalation=risk_result["escalation"],
        message=message,
        suggested_conditions=suggested_conditions,
        suggested_medicines=suggested_medicines,
        medicine_disclaimer=MEDICINE_DISCLAIMER if suggested_medicines else "",
    )


# ---------------------------------------------------------------------------
# Medicine Lookup Endpoints
# ---------------------------------------------------------------------------
@app.post("/api/medicines", response_model=MedicineResponse)
async def medicines(request: MedicineRequest):
    """Look up medicines for a specific disease/condition."""
    result = lookup_medicines(request.disease)
    return MedicineResponse(
        found=result["found"],
        disease=result["disease"],
        medicines=[MedicineInfo(**m) for m in result["medicines"]],
        disclaimer=result["disclaimer"],
    )


@app.get("/api/diseases")
async def diseases():
    """Return list of all known diseases for autocomplete."""
    return {"diseases": get_all_diseases()}


@app.get("/api/health")
async def health():
    return {"status": "ok", "llm_mode": "openai" if USE_LLM else "mock"}
