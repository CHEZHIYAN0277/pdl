"""
CardioTriage AI - Retrieval-Augmented Generation (RAG) Module

Pure-Python vector store using sentence-transformers + numpy.
No ChromaDB / C++ build tools required.
"""

import numpy as np
from typing import Optional

# ---------------------------------------------------------------------------
# Try to load sentence-transformers; fall back to TF-IDF if unavailable
# ---------------------------------------------------------------------------
_model = None
_use_st = False

try:
    from sentence_transformers import SentenceTransformer
    _model = SentenceTransformer("all-MiniLM-L6-v2")
    _use_st = True
    print("[RAG] Using sentence-transformers embeddings")
except Exception:
    print("[RAG] sentence-transformers unavailable, using TF-IDF fallback")

# ---------------------------------------------------------------------------
# Cardiac Knowledge Base Documents
# ---------------------------------------------------------------------------
KNOWLEDGE_DOCS: list[dict[str, str]] = [
    {
        "id": "doc_chest_pain_not_emergency",
        "title": "When chest pain is not an emergency",
        "content": (
            "Not all chest pain indicates a heart attack. Musculoskeletal chest "
            "pain, acid reflux (GERD), anxiety-related chest tightness, and "
            "costochondritis can all cause chest discomfort. These are usually "
            "sharp, brief, and may change with position or breathing. If the "
            "pain is reproducible by pressing on the chest wall, it is more "
            "likely musculoskeletal. However, any new or unexplained chest pain "
            "should be evaluated by a healthcare professional to rule out "
            "cardiac causes."
        ),
    },
    {
        "id": "doc_heart_attack_warnings",
        "title": "Warning signs of a heart attack",
        "content": (
            "Classic warning signs of a heart attack include: pressure, "
            "squeezing, or pain in the center of the chest lasting more than "
            "a few minutes; pain spreading to the shoulders, neck, jaw, or "
            "arms; shortness of breath with or without chest discomfort; cold "
            "sweat, nausea, or lightheadedness. Women may experience atypical "
            "symptoms such as unusual fatigue, back pain, or jaw pain without "
            "chest pressure. If you suspect a heart attack, call emergency "
            "services immediately."
        ),
    },
    {
        "id": "doc_when_to_visit_er",
        "title": "When to visit the emergency room for cardiac symptoms",
        "content": (
            "Visit the emergency room immediately if you experience: sudden "
            "severe chest pain or pressure; chest pain accompanied by "
            "shortness of breath, sweating, nausea, or dizziness; fainting "
            "or loss of consciousness; a very rapid or irregular heartbeat "
            "with feeling faint; sudden severe headache with no known cause; "
            "or sudden numbness or weakness. Do not drive yourself to the ER "
            "if you are experiencing these symptoms. Call 911 or your local "
            "emergency number."
        ),
    },
    {
        "id": "doc_angina_vs_heart_attack",
        "title": "Angina vs heart attack - understanding the difference",
        "content": (
            "Angina is chest pain caused by reduced blood flow to the heart. "
            "Stable angina is predictable, occurs during exertion, and "
            "resolves with rest or nitroglycerin within 5 minutes. Unstable "
            "angina is new, worsening, or occurs at rest, and may signal an "
            "impending heart attack. A heart attack occurs when blood flow to "
            "part of the heart is completely blocked, causing permanent damage. "
            "Unlike stable angina, heart attack pain does not resolve with "
            "rest and requires emergency treatment."
        ),
    },
    {
        "id": "doc_shortness_of_breath",
        "title": "Shortness of breath and cardiac health",
        "content": (
            "Shortness of breath (dyspnea) can be a sign of heart failure, "
            "coronary artery disease, or arrhythmia. Cardiac-related dyspnea "
            "often worsens with exertion and may be accompanied by fatigue, "
            "swelling in the legs or ankles, and difficulty lying flat "
            "(orthopnea). Non-cardiac causes include asthma, COPD, anaemia, "
            "or anxiety. New-onset shortness of breath, especially with "
            "exertion, should be evaluated by a doctor to determine whether "
            "it is related to heart function."
        ),
    },
    {
        "id": "doc_palpitations",
        "title": "Understanding heart palpitations",
        "content": (
            "Heart palpitations feel like your heart is racing, pounding, "
            "fluttering, or skipping beats. Most palpitations are harmless "
            "and caused by stress, caffeine, nicotine, or exercise. However, "
            "palpitations can sometimes indicate arrhythmias such as atrial "
            "fibrillation, supraventricular tachycardia, or ventricular "
            "tachycardia. Seek medical evaluation if palpitations are "
            "accompanied by dizziness, fainting, chest pain, or severe "
            "shortness of breath, or if they last longer than a few minutes."
        ),
    },
    {
        "id": "doc_heart_failure_signs",
        "title": "Early signs of heart failure",
        "content": (
            "Heart failure develops gradually. Early signs include: fatigue "
            "and weakness during normal activities; swelling in feet, ankles, "
            "legs, or abdomen (edema); persistent cough or wheezing with "
            "white or pink phlegm; rapid weight gain from fluid retention; "
            "increased need to urinate at night; difficulty concentrating; "
            "and shortness of breath during activity or when lying down. "
            "Early detection and treatment can significantly improve quality "
            "of life and outcomes."
        ),
    },
    {
        "id": "doc_lifestyle_heart_health",
        "title": "General heart health and lifestyle guidance",
        "content": (
            "Maintaining heart health involves regular physical activity "
            "(at least 150 minutes of moderate exercise per week), eating a "
            "balanced diet rich in fruits, vegetables, whole grains, and lean "
            "proteins, maintaining a healthy weight, managing stress, avoiding "
            "tobacco, and limiting alcohol consumption. Regular check-ups with "
            "your healthcare provider, monitoring blood pressure and "
            "cholesterol, and knowing your family history are also important "
            "steps in preventing heart disease."
        ),
    },
    {
        "id": "doc_risk_factors",
        "title": "Cardiac risk factors to be aware of",
        "content": (
            "Major risk factors for heart disease include: high blood pressure, "
            "high cholesterol, smoking, diabetes, obesity, physical inactivity, "
            "unhealthy diet, excessive alcohol use, chronic stress, and family "
            "history of heart disease. Age and gender also play a role: men "
            "over 45 and women over 55 are at higher risk. Some risk factors "
            "like age and family history cannot be changed, but many can be "
            "managed through lifestyle modifications and medical guidance."
        ),
    },
    {
        "id": "doc_when_to_see_doctor",
        "title": "When to see a doctor about your heart",
        "content": (
            "Schedule an appointment with your doctor if you experience: "
            "recurring chest discomfort during physical activity; unexplained "
            "shortness of breath; swelling in the lower extremities; frequent "
            "heart palpitations; persistent fatigue that limits daily "
            "activities; high blood pressure readings; or a family history of "
            "heart disease. Regular cardiac screenings are recommended for "
            "adults over 40 or those with known risk factors. Early evaluation "
            "can lead to better outcomes."
        ),
    },
]

# ---------------------------------------------------------------------------
# In-memory vector store
# ---------------------------------------------------------------------------
_doc_texts = [doc["content"] for doc in KNOWLEDGE_DOCS]
_doc_embeddings: Optional[np.ndarray] = None


def _compute_embeddings():
    """Compute and cache document embeddings at startup."""
    global _doc_embeddings
    if _doc_embeddings is not None:
        return

    if _use_st and _model is not None:
        _doc_embeddings = _model.encode(_doc_texts, normalize_embeddings=True)
        print(f"[RAG] Embedded {len(_doc_texts)} documents ({_doc_embeddings.shape})")
    else:
        # TF-IDF fallback using simple word overlap scoring
        _doc_embeddings = None
        print(f"[RAG] Using keyword fallback for {len(_doc_texts)} documents")


def _keyword_score(query: str, text: str) -> float:
    """Simple word-overlap similarity for fallback mode."""
    q_words = set(query.lower().split())
    t_words = set(text.lower().split())
    if not q_words:
        return 0.0
    return len(q_words & t_words) / len(q_words)


# Seed on import
_compute_embeddings()


def retrieve_context(query: str, top_k: int = 3) -> list[dict[str, str]]:
    """
    Retrieve the top-k most relevant knowledge chunks for *query*.
    Returns a list of dicts with 'title' and 'content' keys.
    """
    if _use_st and _model is not None and _doc_embeddings is not None:
        # Semantic search with cosine similarity
        query_emb = _model.encode([query], normalize_embeddings=True)
        scores = np.dot(_doc_embeddings, query_emb.T).flatten()
    else:
        # Keyword fallback
        scores = np.array([_keyword_score(query, t) for t in _doc_texts])

    # Get top-k indices (descending score)
    top_indices = np.argsort(scores)[::-1][:top_k]

    chunks: list[dict[str, str]] = []
    for idx in top_indices:
        chunks.append({
            "title": KNOWLEDGE_DOCS[idx]["title"],
            "content": KNOWLEDGE_DOCS[idx]["content"],
        })
    return chunks
