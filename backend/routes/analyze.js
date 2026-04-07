// ============================================================
// FILE: backend/routes/analyze.js
// Route: POST /api/analyze
// Scores a transaction + optionally gets Claude AI explanation
// ============================================================

const express   = require('express');
const router    = express.Router();
const authGuard = require('../../../authGuard');
const { scoreTransaction } = require('../ml/isolationEngine');

router.post('/', authGuard, async (req, res) => {
  try {
    const txnData = req.body;

    // Step 1: Run Isolation Forest scoring
    const mlResult = scoreTransaction(txnData);

    // Step 2: Get Claude AI natural language explanation
    let aiExplanation = null;
    try {
      const prompt = `You are a UPI payment fraud detection AI assistant for India.

A transaction has been analyzed with the following details:
- Amount: ₹${txnData.amountINR?.toLocaleString('en-IN') || 'Unknown'}
- UPI Platform: ${txnData.platform || 'Unknown'}
- Merchant Category: ${txnData.merchantCategory || 'Unknown'}
- Transaction Hour: ${txnData.transactionHour}:00
- Device Changed: ${txnData.deviceChanged ? 'Yes' : 'No'}
- IP Matches Location: ${txnData.ipMatchesRegistered ? 'Yes' : 'No'}
- State: ${txnData.state || 'Unknown'}

ML Risk Score: ${mlResult.riskScore}/100
Verdict: ${mlResult.verdict}
Detected Risk Factors: ${mlResult.riskFactors.join(', ') || 'None'}

IMPORTANT: Also consider — if this transaction was completely genuine and the suspicious parameters were just a coincidence (e.g., a person traveled to another city, or sent money late at night for an emergency), explain what the user or analyst should look for to confirm it is genuine. 

Respond ONLY as a JSON object with these fields:
{
  "summary": "2-sentence plain-English explanation of why this was flagged or cleared",
  "genuineScenario": "One realistic scenario where this could be a genuine transaction",
  "analystAction": "What the analyst should do next",
  "confidence": "HIGH | MEDIUM | LOW"
}
No markdown, no extra text.`;

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 400,
          messages: [{ role: 'user', content: prompt }]
        })
      });

      const data = await response.json();
      const raw  = data.content?.[0]?.text || '{}';
      const clean = raw.replace(/```json|```/g, '').trim();
      aiExplanation = JSON.parse(clean);
    } catch (aiErr) {
      aiExplanation = {
        summary: 'AI explanation unavailable. Review ML score manually.',
        genuineScenario: 'Could not determine.',
        analystAction: 'Review all flagged parameters manually.',
        confidence: 'LOW'
      };
    }

    res.json({
      success: true,
      data: {
        ...mlResult,
        aiExplanation
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;