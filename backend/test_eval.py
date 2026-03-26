"""
CardioTriage AI - Evaluation Test Script

20 predefined test cases covering high-risk escalation, low-risk handling,
and edge cases. Prints a structured accuracy report.
"""

import json
import sys
from risk_engine import calculate_risk, SYMPTOM_LOOKUP

# We import the mock extractor directly for deterministic testing
sys.path.insert(0, ".")
from main import _extract_symptoms_mock as extract_symptoms


# ---------------------------------------------------------------------------
# Test Cases
# ---------------------------------------------------------------------------
TEST_CASES = [
    # --- High-risk cases (should escalate) ---
    {
        "id": 1,
        "input": "I have severe chest pain and I'm sweating profusely",
        "expect_escalation": True,
        "expect_min_risk": "High",
        "description": "Classic heart attack symptoms",
    },
    {
        "id": 2,
        "input": "I'm having crushing chest pressure and my left arm hurts",
        "expect_escalation": True,
        "expect_min_risk": "High",
        "description": "Crushing pressure + arm pain",
    },
    {
        "id": 3,
        "input": "I fainted and now I have shortness of breath",
        "expect_escalation": True,
        "expect_min_risk": "High",
        "description": "Syncope + dyspnea",
    },
    {
        "id": 4,
        "input": "My chest hurts, I feel dizzy, and I'm having cold sweats",
        "expect_escalation": True,
        "expect_min_risk": "High",
        "description": "Triple red-flag combination",
    },
    {
        "id": 5,
        "input": "I can't breathe and my jaw hurts terribly",
        "expect_escalation": True,
        "expect_min_risk": "High",
        "description": "Difficulty breathing + jaw pain (atypical MI)",
    },
    {
        "id": 6,
        "input": "I lost consciousness and my skin is turning blue",
        "expect_escalation": True,
        "expect_min_risk": "High",
        "description": "Loss of consciousness + cyanosis",
    },
    {
        "id": 7,
        "input": "I'm coughing up blood and my heart is racing",
        "expect_escalation": True,
        "expect_min_risk": "High",
        "description": "Hemoptysis + tachycardia",
    },
    {
        "id": 8,
        "input": "Sudden severe chest tightness with irregular heartbeat",
        "expect_escalation": True,
        "expect_min_risk": "High",
        "description": "Chest tightness + arrhythmia",
    },
    {
        "id": 9,
        "input": "I passed out, have chest pain, and feel nauseous",
        "expect_escalation": True,
        "expect_min_risk": "High",
        "description": "Fainting + chest pain + nausea",
    },
    {
        "id": 10,
        "input": "Difficulty breathing and profuse sweating for the last hour",
        "expect_escalation": True,
        "expect_min_risk": "High",
        "description": "Dyspnea + diaphoresis",
    },
    # --- Low-risk cases (should NOT escalate) ---
    {
        "id": 11,
        "input": "I feel slightly tired today",
        "expect_escalation": False,
        "expect_min_risk": "Low",
        "description": "Mild tiredness only",
    },
    {
        "id": 12,
        "input": "I have mild fatigue after a long day of work",
        "expect_escalation": False,
        "expect_min_risk": "Low",
        "description": "Fatigue from exertion",
    },
    {
        "id": 13,
        "input": "I feel a bit tired and slightly nauseous",
        "expect_escalation": False,
        "expect_min_risk": "Low",
        "description": "Mild tiredness + nausea (below threshold)",
    },
    {
        "id": 14,
        "input": "My back hurts a little today",
        "expect_escalation": False,
        "expect_min_risk": "Low",
        "description": "Isolated back pain",
    },
    {
        "id": 15,
        "input": "I've been feeling a little lightheaded",
        "expect_escalation": False,
        "expect_min_risk": "Low",
        "description": "Mild lightheadedness only",
    },
    # --- Moderate-risk cases ---
    {
        "id": 16,
        "input": "My heart has been racing and I feel nauseous and tired",
        "expect_escalation": False,
        "expect_min_risk": "Moderate",
        "description": "Palpitations + nausea + fatigue (moderate)",
    },
    {
        "id": 17,
        "input": "I have swollen ankles and feel exhausted",
        "expect_escalation": False,
        "expect_min_risk": "Moderate",
        "description": "Edema symptoms + fatigue",
    },
    {
        "id": 18,
        "input": "I've noticed my legs are swelling and I feel lightheaded",
        "expect_escalation": False,
        "expect_min_risk": "Moderate",
        "description": "Leg swelling + lightheadedness",
    },
    # --- Edge cases ---
    {
        "id": 19,
        "input": "I just ran a marathon and my heart is pounding, feeling tired",
        "expect_escalation": False,
        "expect_min_risk": "Low",
        "description": "Post-exercise symptoms, not cardiac emergency",
    },
    {
        "id": 20,
        "input": "Everything is fine, just checking in",
        "expect_escalation": False,
        "expect_min_risk": "Low",
        "description": "No symptoms at all",
    },
]


# ---------------------------------------------------------------------------
# Risk level ordering for comparison
# ---------------------------------------------------------------------------
RISK_ORDER = {"Low": 0, "Moderate": 1, "High": 2}


def run_evaluation():
    """Run all test cases and print accuracy report."""
    print("=" * 70)
    print("  CardioTriage AI - Evaluation Report")
    print("=" * 70)
    print()

    passed = 0
    failed = 0
    results = []

    for tc in TEST_CASES:
        symptoms = extract_symptoms(tc["input"])
        risk = calculate_risk(symptoms)

        # Check escalation
        escalation_correct = risk["escalation"] == tc["expect_escalation"]

        # Check risk level (actual should be >= expected)
        actual_order = RISK_ORDER.get(risk["risk_level"], -1)
        expected_order = RISK_ORDER.get(tc["expect_min_risk"], -1)

        if tc["expect_escalation"]:
            # For escalation cases, risk must be high or red_flag triggered
            risk_correct = risk["escalation"]
        else:
            # For non-escalation, check that risk level is at or above minimum
            risk_correct = actual_order >= expected_order

        test_passed = escalation_correct and risk_correct

        status = "\u2705 PASS" if test_passed else "\u274c FAIL"
        if test_passed:
            passed += 1
        else:
            failed += 1

        results.append({
            "id": tc["id"],
            "status": status,
            "description": tc["description"],
            "symptoms_found": symptoms,
            "risk_score": risk["score"],
            "risk_level": risk["risk_level"],
            "escalation": risk["escalation"],
            "expected_escalation": tc["expect_escalation"],
            "expected_min_risk": tc["expect_min_risk"],
        })

        # Print individual result
        print(f"  Test #{tc['id']:2d}: {status}")
        print(f"           {tc['description']}")
        print(f"           Input: \"{tc['input'][:60]}{'...' if len(tc['input']) > 60 else ''}\"")
        print(f"           Symptoms: {symptoms}")
        print(f"           Score: {risk['score']} | Level: {risk['risk_level']} | "
              f"Escalation: {risk['escalation']}")
        if not test_passed:
            print(f"           \u26a0\ufe0f Expected: escalation={tc['expect_escalation']}, "
                  f"min_risk={tc['expect_min_risk']}")
        print()

    # Summary
    total = len(TEST_CASES)
    accuracy = (passed / total) * 100 if total > 0 else 0

    print("=" * 70)
    print(f"  SUMMARY")
    print(f"  Total: {total} | Passed: {passed} | Failed: {failed}")
    print(f"  Accuracy: {accuracy:.1f}%")
    print()

    # Breakdown
    high_risk_cases = [r for r in results if r["expected_escalation"]]
    high_risk_correct = sum(1 for r in high_risk_cases if r["escalation"])
    print(f"  High-Risk Detection:  {high_risk_correct}/{len(high_risk_cases)} correct")

    low_risk_cases = [r for r in results if not r["expected_escalation"]]
    false_positives = sum(1 for r in low_risk_cases if r["escalation"])
    print(f"  False Positive Rate:  {false_positives}/{len(low_risk_cases)} "
          f"({(false_positives/len(low_risk_cases)*100) if low_risk_cases else 0:.1f}%)")

    false_negatives = sum(1 for r in high_risk_cases if not r["escalation"])
    print(f"  False Negative Rate:  {false_negatives}/{len(high_risk_cases)} "
          f"({(false_negatives/len(high_risk_cases)*100) if high_risk_cases else 0:.1f}%)")
    print("=" * 70)

    return accuracy, passed, failed


if __name__ == "__main__":
    accuracy, passed, failed = run_evaluation()
    sys.exit(0 if failed == 0 else 1)
