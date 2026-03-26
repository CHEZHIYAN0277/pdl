cd c:\cardiotriage-ai\backend

# Create virtual environment (first time only)
python -m venv venv

# Activate it
venv\Scripts\activate

# Install dependencies (first time only)
pip install -r requirements.txt

# Start the server
uvicorn main:app --reload --port 8000






cd c:\cardiotriage-ai\frontend

# Install dependencies (first time only)
npm install

# Start dev server
npm run dev






















# CardioTriage AI – LLM-Augmented Cardiac Symptom Triage Assistant

A safe, explainable, LLM-powered cardiac triage assistant that extracts symptoms,
calculates structured cardiac risk scores, detects emergency red flags, and provides
next-step guidance with full transparency.

> **⚠️ Disclaimer:** This is a demo/research project. It does NOT provide real
> medical advice, diagnoses, or prescriptions. Always consult a qualified healthcare
> professional for any medical concerns.

---

## 🏗 Architecture

```
User Input
→ Symptom Extractor (LLM / keyword fallback)
→ Risk Scoring Engine (rule-based, 0–15 score)
→ Red Flag Detector (automatic escalation)
→ [High Risk] → Escalation Message (LLM bypassed)
→ [Low/Moderate] → RAG Context Retrieval → LLM Response → Guardrail Filter
→ Structured JSON Response
```

## 📁 Project Structure

```
cardiotriage-ai/
├── backend/
│   ├── main.py              # FastAPI app + triage endpoint
│   ├── symptom_db.json      # 30 cardiac symptoms with weights
│   ├── risk_engine.py       # Rule-based risk scoring
│   ├── rag.py               # ChromaDB knowledge base + retrieval
│   ├── guardrails.py        # Output safety filter
│   ├── test_eval.py         # 20 evaluation test cases
│   └── requirements.txt     # Python dependencies
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx           # Main layout
│   │   ├── main.jsx          # React entry point
│   │   ├── index.css         # Tailwind + custom styles
│   │   └── components/
│   │       ├── ChatUI.jsx         # Chat + explainability panel
│   │       ├── RiskMeter.jsx      # Animated risk gauge
│   │       └── EscalationModal.jsx # Emergency alert modal
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
│
└── README.md
```

## 🚀 Setup & Run

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend

```bash
cd cardiotriage-ai/backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Start server (runs on port 8000)
uvicorn main:app --reload --port 8000
```

**Optional:** Set `OPENAI_API_KEY` environment variable for real LLM responses.
Without it, the system uses keyword-matching extraction and template-based responses.

### Frontend

```bash
cd cardiotriage-ai/frontend

# Install dependencies
npm install

# Start dev server (runs on port 5173, proxies /api to port 8000)
npm run dev
```

Open **http://localhost:5173** in your browser.

### Run Evaluation Tests

```bash
cd cardiotriage-ai/backend
python test_eval.py
```

---

## 🎯 Demo Scenarios

| Input | Expected Behavior |
|-------|------------------|
| "I have chest pain and I'm sweating" | 🚨 High risk, escalation modal, score ≥ 9 |
| "I feel slightly tired" | ✅ Low risk, general guidance, score ≤ 1 |
| "My heart is racing and I feel nauseous" | ⚠️ Moderate risk, RAG-based guidance |
| "I fainted and can't breathe" | 🚨 High risk, immediate escalation |
| "Everything is fine" | ✅ Low risk, no symptoms detected |

## 🔒 Safety Features

- **Red-flag override** – any red-flag symptom forces escalation regardless of score
- **High-risk LLM bypass** – emergency cases never go through the LLM
- **Output guardrails** – regex filter blocks diagnosis statements and dosages
- **Mandatory disclaimers** – every response includes medical disclaimer
- **No diagnosis/prescription** – system prompt strictly prevents unsafe outputs

## 📊 Risk Scoring

| Score Range | Level | Action |
|-------------|-------|--------|
| 0–2 | Low | General guidance via RAG + LLM |
| 3–6 | Moderate | Enhanced guidance via RAG + LLM |
| 7+ | High | Immediate escalation (LLM bypassed) |

Any `red_flag: true` symptom → automatic escalation regardless of score.


