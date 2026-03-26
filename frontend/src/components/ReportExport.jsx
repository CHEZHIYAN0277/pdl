import React from 'react';

/**
 * ReportExport – Generate and print/save a professional PDF triage report
 * Props:
 *   triageResult  – latest triage response data
 *   riskHistory   – array of risk history entries
 *   patientProfile – patient profile object
 */
export default function ReportExport({ triageResult, riskHistory = [], patientProfile = {} }) {
    if (!triageResult) return null;

    const handleExport = () => {
        const reportWindow = window.open('', '_blank', 'width=800,height=1000');
        if (!reportWindow) {
            alert('Please allow popups to export the report.');
            return;
        }

        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
        const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        const sessionId = `CT-${Date.now().toString(36).toUpperCase()}`;

        const riskColor = triageResult.risk_level === 'High' ? '#ef4444'
            : triageResult.risk_level === 'Moderate' ? '#f59e0b' : '#10b981';

        const profileHtml = patientProfile.age ? `
            <div class="section">
                <h2>👤 Patient Profile</h2>
                <table>
                    <tr><td><strong>Age</strong></td><td>${patientProfile.age || 'N/A'}</td></tr>
                    <tr><td><strong>Gender</strong></td><td>${patientProfile.gender ? patientProfile.gender.charAt(0).toUpperCase() + patientProfile.gender.slice(1) : 'N/A'}</td></tr>
                    <tr><td><strong>Smoker</strong></td><td>${patientProfile.smoker ? 'Yes' : 'No'}</td></tr>
                    <tr><td><strong>Diabetes</strong></td><td>${patientProfile.diabetes ? 'Yes' : 'No'}</td></tr>
                    <tr><td><strong>Family History</strong></td><td>${patientProfile.family_history ? 'Yes' : 'No'}</td></tr>
                    <tr><td><strong>Previous Cardiac Event</strong></td><td>${patientProfile.previous_cardiac_event ? 'Yes' : 'No'}</td></tr>
                </table>
            </div>
        ` : '';

        const symptomsHtml = triageResult.symptoms_detected?.length > 0
            ? triageResult.symptoms_detected.map(s => `<span class="tag">${s}</span>`).join('')
            : '<span class="tag" style="background:#f3f4f6;color:#6b7280;">No symptoms detected</span>';

        const contributorsHtml = triageResult.risk_contributors?.length > 0
            ? triageResult.risk_contributors.map(rc => `
                <tr>
                    <td>${rc.symptom}</td>
                    <td style="text-align:center;font-weight:600;">+${rc.weight}</td>
                    <td style="text-align:center;">${rc.red_flag ? '🚩 Yes' : 'No'}</td>
                </tr>
            `).join('')
            : '<tr><td colspan="3" style="text-align:center;color:#9ca3af;">No risk contributors</td></tr>';

        const medicinesHtml = triageResult.suggested_medicines?.length > 0
            ? triageResult.suggested_medicines.map(dm => `
                <div class="medicine-group">
                    <h3>🫀 ${dm.disease}</h3>
                    <table>
                        <thead><tr><th>Medicine</th><th>Category</th><th>Use</th></tr></thead>
                        <tbody>
                            ${dm.medicines.map(m => `
                                <tr><td><strong>${m.name}</strong></td><td>${m.category}</td><td>${m.use}</td></tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `).join('')
            : '';

        const historyHtml = riskHistory.length > 1
            ? `<div class="section">
                <h2>📊 Risk Score History</h2>
                <table>
                    <thead><tr><th>#</th><th>Score</th><th>Level</th><th>Symptoms</th></tr></thead>
                    <tbody>
                        ${riskHistory.map((h, i) => `
                            <tr>
                                <td>${i + 1}</td>
                                <td style="font-weight:600;">${h.score}</td>
                                <td><span style="color:${h.level === 'High' ? '#ef4444' : h.level === 'Moderate' ? '#f59e0b' : '#10b981'};font-weight:600;">${h.level}</span></td>
                                <td>${h.symptoms?.join(', ') || '—'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>`
            : '';

        const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<title>CardioTriage AI Report - ${sessionId}</title>
<style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; color: #1f2937; padding: 40px; max-width: 800px; margin: 0 auto; }
    .header { text-align: center; border-bottom: 3px solid #6172f3; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { font-size: 24px; color: #1e1b4b; margin-bottom: 4px; }
    .header .subtitle { font-size: 12px; color: #6b7280; }
    .header .meta { display: flex; justify-content: center; gap: 24px; margin-top: 12px; font-size: 11px; color: #9ca3af; }
    .risk-banner { padding: 20px; border-radius: 12px; text-align: center; margin-bottom: 24px; }
    .risk-banner h2 { font-size: 28px; margin-bottom: 4px; }
    .risk-banner .level { font-size: 14px; text-transform: uppercase; letter-spacing: 2px; font-weight: 700; }
    .section { margin-bottom: 24px; }
    .section h2 { font-size: 16px; color: #374151; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 8px 12px; border-bottom: 1px solid #f3f4f6; text-align: left; }
    th { background: #f9fafb; font-weight: 600; color: #374151; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
    .tag { display: inline-block; padding: 3px 10px; border-radius: 6px; background: #eff6ff; color: #3b82f6; font-size: 12px; margin: 2px; font-weight:500; }
    .medicine-group { margin: 12px 0; }
    .medicine-group h3 { font-size: 14px; color: #4b5563; margin-bottom: 8px; }
    .disclaimer { margin-top: 32px; padding: 16px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; font-size: 11px; color: #92400e; }
    .footer { margin-top: 24px; text-align: center; font-size: 10px; color: #d1d5db; }
    @media print { body { padding: 20px; } }
</style></head><body>
    <div class="header">
        <h1>❤️ CardioTriage AI</h1>
        <div class="subtitle">Cardiac Symptom Triage Assessment Report</div>
        <div class="meta">
            <span>📅 ${dateStr} at ${timeStr}</span>
            <span>🔖 Session: ${sessionId}</span>
        </div>
    </div>

    <div class="risk-banner" style="background:${riskColor}15;border:2px solid ${riskColor}40;">
        <h2 style="color:${riskColor};">Risk Score: ${triageResult.risk_score}</h2>
        <div class="level" style="color:${riskColor};">${triageResult.risk_level} Risk ${triageResult.red_flag ? '🚩 RED FLAG' : ''}</div>
        ${triageResult.escalation ? '<div style="margin-top:8px;font-size:13px;color:#ef4444;font-weight:600;">🚨 ESCALATION TRIGGERED — Immediate attention required</div>' : ''}
    </div>

    ${profileHtml}

    <div class="section">
        <h2>🔍 Detected Symptoms</h2>
        <div style="padding:8px 0;">${symptomsHtml}</div>
    </div>

    <div class="section">
        <h2>⚖️ Risk Breakdown</h2>
        <table>
            <thead><tr><th>Factor</th><th style="text-align:center;">Weight</th><th style="text-align:center;">Red Flag</th></tr></thead>
            <tbody>
                ${contributorsHtml}
                <tr style="border-top:2px solid #e5e7eb;font-weight:700;">
                    <td>Total Score</td>
                    <td style="text-align:center;">${triageResult.risk_score}</td>
                    <td></td>
                </tr>
            </tbody>
        </table>
    </div>

    ${medicinesHtml ? `<div class="section"><h2>💊 Suggested Medicines</h2>${medicinesHtml}</div>` : ''}

    ${historyHtml}

    <div class="section">
        <h2>💬 Assessment Message</h2>
        <div style="padding:12px;background:#f9fafb;border-radius:8px;font-size:13px;line-height:1.6;white-space:pre-line;">${triageResult.message}</div>
    </div>

    <div class="disclaimer">
        <strong>⚠️ Medical Disclaimer:</strong> This report is generated by CardioTriage AI for informational purposes only. 
        It does NOT constitute medical advice, diagnosis, or prescription. The information should not be used as a substitute 
        for professional medical consultation. Always seek the advice of a qualified healthcare provider with any questions 
        regarding a medical condition. If you think you may have a medical emergency, call your doctor or emergency services immediately.
    </div>

    <div class="footer">
        Generated by CardioTriage AI • This is an automated assessment report • Not for clinical use
    </div>

    <script>window.onload = function() { window.print(); }</script>
</body></html>`;

        reportWindow.document.write(html);
        reportWindow.document.close();
    };

    return (
        <button
            onClick={handleExport}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 
                bg-gradient-to-r from-emerald-600/80 to-teal-600/80 
                hover:from-emerald-500/80 hover:to-teal-500/80
                text-white text-sm font-semibold rounded-xl 
                transition-all duration-300 shadow-lg shadow-emerald-600/15
                active:scale-95"
        >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export Assessment Report (PDF)
        </button>
    );
}
