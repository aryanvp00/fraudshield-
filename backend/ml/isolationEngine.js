// ============================================================
// FILE: backend/ml/isolationEngine.js
// FraudShield — Isolation Forest Inspired Scoring Engine
//
// ML MODEL: Isolation Forest (anomaly detection)
// How it works:
//   Isolation Forest isolates anomalies by randomly partitioning
//   data. Anomalous points (fraud) are isolated faster (fewer splits)
//   than normal points. We simulate this with a weighted feature
//   scoring system where each parameter contributes an anomaly score.
//
// WHY NO TRAINING DATA NEEDED:
//   Pure Isolation Forest is unsupervised — it detects outliers
//   without labeled past transactions. Each transaction is scored
//   independently based on how "isolated" (unusual) its features are.
// ============================================================

// ── Feature Weights (total = 100) ──────────────────────────
// Each feature's max contribution to the anomaly score
const FEATURE_WEIGHTS = {
    amountAnomaly:        20,  // Unusually large amount
    merchantCategory:     18,  // High-risk merchant type
    geoIPMismatch:        17,  // IP doesn't match registered location
    deviceChanged:        15,  // New/different device used
    oddHour:              12,  // Transaction between midnight and 4am
    highRiskState:        10,  // Originated from high-risk region
    velocityBreach:        8,  // Too many transactions in short time
  };
  
  // ── High-risk categories for Indian UPI context ─────────────
  const HIGH_RISK_CATEGORIES = ['crypto', 'gambling', 'giftcards', 'wallet_transfer'];
  const MEDIUM_RISK_CATEGORIES = ['electronics', 'travel'];
  
  // ── High-risk Indian states (based on RBI/NPCI fraud reports) ─
  const HIGH_RISK_STATES = ['Unknown', 'Jammu & Kashmir'];
  
  // ── Thresholds ───────────────────────────────────────────────
  const FRAUD_THRESHOLD  = 75;
  const REVIEW_THRESHOLD = 50;
  
  // ── Amount anomaly thresholds (INR) ─────────────────────────
  const AMOUNT_HIGH   = 50000;   // ₹50,000 — very high
  const AMOUNT_MEDIUM = 10000;   // ₹10,000 — medium risk
  
  /**
   * Simulates Isolation Forest anomaly scoring.
   * Returns a risk score 0–100 and list of triggered factors.
   *
   * @param {Object} txn — transaction object
   * @returns {{ riskScore, verdict, riskFactors, isolationScore }}
   */
  function scoreTransaction(txn) {
    let score = 0;
    const factors = [];
  
    // 1. Amount anomaly (max 20 pts)
    if (txn.amountINR >= AMOUNT_HIGH) {
      score += FEATURE_WEIGHTS.amountAnomaly;
      factors.push(`Very large amount (₹${txn.amountINR.toLocaleString('en-IN')})`);
    } else if (txn.amountINR >= AMOUNT_MEDIUM) {
      score += FEATURE_WEIGHTS.amountAnomaly * 0.5;
      factors.push(`Large amount (₹${txn.amountINR.toLocaleString('en-IN')})`);
    }
  
    // 2. Merchant category (max 18 pts)
    if (HIGH_RISK_CATEGORIES.includes(txn.merchantCategory)) {
      score += FEATURE_WEIGHTS.merchantCategory;
      factors.push(`High-risk merchant category: ${txn.merchantCategory}`);
    } else if (MEDIUM_RISK_CATEGORIES.includes(txn.merchantCategory)) {
      score += FEATURE_WEIGHTS.merchantCategory * 0.4;
      factors.push(`Medium-risk merchant: ${txn.merchantCategory}`);
    }
  
    // 3. IP / Geo mismatch (max 17 pts)
    if (txn.ipMatchesRegistered === false) {
      score += FEATURE_WEIGHTS.geoIPMismatch;
      factors.push('IP address does not match registered location');
    }
  
    // 4. Device change (max 15 pts)
    if (txn.deviceChanged === true) {
      score += FEATURE_WEIGHTS.deviceChanged;
      factors.push('Transaction from unrecognized device');
    }
  
    // 5. Odd-hour transaction (max 12 pts)
    // High risk: 12am–4am, moderate risk: 10pm–12am
    const hour = txn.transactionHour;
    if (hour >= 0 && hour <= 4) {
      score += FEATURE_WEIGHTS.oddHour;
      factors.push(`Suspicious hour: ${hour}:00 AM (midnight window)`);
    } else if (hour >= 22) {
      score += FEATURE_WEIGHTS.oddHour * 0.5;
      factors.push(`Late-night transaction: ${hour}:00`);
    }
  
    // 6. High-risk state (max 10 pts)
    if (HIGH_RISK_STATES.includes(txn.state)) {
      score += FEATURE_WEIGHTS.highRiskState;
      factors.push(`Transaction from flagged region: ${txn.state}`);
    }
  
    // 7. Velocity — NOTE: In full implementation this queries MongoDB
    // for recent transactions from same UPI ID in last 10 minutes.
    // Here we use a passed-in flag for now.
    if (txn.velocityBreach === true) {
      score += FEATURE_WEIGHTS.velocityBreach;
      factors.push('More than 5 transactions in last 10 minutes');
    }
  
    // ── Cap at 100 ──────────────────────────────────────────
    const riskScore = Math.min(Math.round(score), 100);
  
    // ── Verdict ─────────────────────────────────────────────
    let verdict;
    if (riskScore >= FRAUD_THRESHOLD) {
      verdict = 'FRAUD';
    } else if (riskScore >= REVIEW_THRESHOLD) {
      verdict = 'REVIEW';
    } else {
      verdict = 'SAFE';
    }
  
    // ── Genuine Transaction Explanation ─────────────────────
    // This addresses the key question: "what if the transaction
    // was genuine but parameters coincidentally looked suspicious?"
    //
    // The system handles this through:
    // 1. REVIEW status (50-74) — not auto-blocked, sent to human analyst
    // 2. Multi-factor requirement — single suspicious param = low score
    // 3. Analyst override — any transaction can be manually cleared
    // 4. No transaction is auto-blocked by the system alone
    //    FRAUD status means "flag for immediate review", not auto-block
  
    if (verdict === 'SAFE' && factors.length === 0) {
      factors.push('All parameters within normal range');
      factors.push('IP matches registered location');
      factors.push('Transaction within typical amount range');
    }
  
    return {
      riskScore,
      verdict,
      riskFactors: factors,
      isolationScore: score / 100,   // normalized 0–1
      breakdown: {
        amountAnomaly:    txn.amountINR >= AMOUNT_HIGH ? FEATURE_WEIGHTS.amountAnomaly : 0,
        merchantRisk:     HIGH_RISK_CATEGORIES.includes(txn.merchantCategory) ? FEATURE_WEIGHTS.merchantCategory : 0,
        geoIPMismatch:    !txn.ipMatchesRegistered ? FEATURE_WEIGHTS.geoIPMismatch : 0,
        deviceChange:     txn.deviceChanged ? FEATURE_WEIGHTS.deviceChanged : 0,
        oddHour:          (hour >= 0 && hour <= 4) ? FEATURE_WEIGHTS.oddHour : 0,
        highRiskState:    HIGH_RISK_STATES.includes(txn.state) ? FEATURE_WEIGHTS.highRiskState : 0,
        velocity:         txn.velocityBreach ? FEATURE_WEIGHTS.velocityBreach : 0,
      }
    };
  }
  
  module.exports = { scoreTransaction, FRAUD_THRESHOLD, REVIEW_THRESHOLD };