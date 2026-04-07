// ============================================================
// FILE: frontend/src/pages/MLModel.jsx
// ML Analyze page — Isolation Forest scoring + AI explanation
// Handles genuine transaction false-positive scenario
// ============================================================

import { useState } from "react";

const C = {
  bg: "#0A0E1A", surface: "#111827", card: "#161D2E",
  border: "#1E2D47", accent: "#00D4FF", accentGlow: "#00D4FF22",
  danger: "#FF4560", dangerGlow: "#FF456022",
  success: "#00E396", warn: "#FEB019", purple: "#775DD0",
  text: "#E2E8F0", muted: "#64748B", dim: "#334155",
};

const PLATFORMS  = ["GPay", "PhonePe", "Paytm", "BHIM", "AmazonPay", "Other"];
const CATEGORIES = ["retail", "crypto", "gambling", "travel", "electronics",
                    "food", "giftcards", "wallet_transfer", "utility", "other"];
const STATES     = ["Maharashtra", "Delhi", "Karnataka", "Tamil Nadu", "Uttar Pradesh",
                    "Gujarat", "Rajasthan", "West Bengal", "Telangana", "Unknown"];

export default function MLModel({ token }) {
  const [form, setForm] = useState({
    amountINR:          "",
    platform:           "GPay",
    merchantCategory:   "retail",
    merchantName:       "",
    state:              "Maharashtra",
    transactionHour:    "14",
    deviceChanged:      "no",
    ipMatchesRegistered:"yes",
    velocityBreach:     "no",
    upiId:              "",
    receiverUpiId:      "",
  });
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const analyze = async () => {
    if (!form.amountINR) { setError("Please enter transaction amount"); return; }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const payload = {
        ...form,
        amountINR:           parseFloat(form.amountINR),
        transactionHour:     parseInt(form.transactionHour),
        deviceChanged:       form.deviceChanged === "yes",
        ipMatchesRegistered: form.ipMatchesRegistered === "yes",
        velocityBreach:      form.velocityBreach === "yes",
      };
      const res  = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) setResult(data.data);
      else setError(data.message || "Analysis failed");
    } catch {
      setError("Cannot connect to server");
    }
    setLoading(false);
  };

  const verdictColor = (v) =>
    v === "FRAUD" ? C.danger : v === "REVIEW" ? C.warn : C.success;

  const inp = {
    background: C.surface, border: `1px solid ${C.border}`,
    borderRadius: 8, padding: "9px 12px", color: C.text,
    fontSize: 13, width: "100%", outline: "none", boxSizing: "border-box",
  };

  const Field = ({ label, children }) => (
    <div>
      <label style={{ fontSize: 11, color: C.muted, display: "block", marginBottom: 4,
        textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</label>
      {children}
    </div>
  );

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

      {/* ── Left: Input Form ─────────────────────────────── */}
      <div style={{ background: C.card, border: `1px solid ${C.border}`,
        borderRadius: 12, padding: 24 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>
          Analyze UPI Transaction
        </h2>
        <p style={{ fontSize: 12, color: C.muted, marginBottom: 20 }}>
          Isolation Forest model scores each transaction independently.
          No historical data required.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Amount (₹)">
              <input type="number" placeholder="e.g. 45000" value={form.amountINR}
                onChange={e => set("amountINR", e.target.value)} style={inp} />
            </Field>
            <Field label="UPI Platform">
              <select value={form.platform} onChange={e => set("platform", e.target.value)} style={inp}>
                {PLATFORMS.map(p => <option key={p}>{p}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Sender UPI ID">
            <input type="text" placeholder="e.g. 9876543210@paytm" value={form.upiId}
              onChange={e => set("upiId", e.target.value)} style={inp} />
          </Field>

          <Field label="Receiver UPI ID">
            <input type="text" placeholder="e.g. merchant@gpay" value={form.receiverUpiId}
              onChange={e => set("receiverUpiId", e.target.value)} style={inp} />
          </Field>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Merchant Category">
              <select value={form.merchantCategory} onChange={e => set("merchantCategory", e.target.value)} style={inp}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="State">
              <select value={form.state} onChange={e => set("state", e.target.value)} style={inp}>
                {STATES.map(s => <option key={s}>{s}</option>)}
              </select>
            </Field>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <Field label="Hour (0–23)">
              <input type="number" min={0} max={23} value={form.transactionHour}
                onChange={e => set("transactionHour", e.target.value)} style={inp} />
            </Field>
            <Field label="Device Changed?">
              <select value={form.deviceChanged} onChange={e => set("deviceChanged", e.target.value)} style={inp}>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            </Field>
            <Field label="IP Matches?">
              <select value={form.ipMatchesRegistered} onChange={e => set("ipMatchesRegistered", e.target.value)} style={inp}>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </Field>
          </div>

          <Field label="Velocity Breach? (5+ txns in 10 min)">
            <select value={form.velocityBreach} onChange={e => set("velocityBreach", e.target.value)} style={inp}>
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </Field>

          {error && <p style={{ color: C.danger, fontSize: 12, margin: 0 }}>{error}</p>}

          <button onClick={analyze} disabled={loading} style={{
            padding: "12px 0", borderRadius: 8, border: "none",
            background: loading ? C.dim : C.accent,
            color: loading ? C.muted : "#0A0E1A",
            fontSize: 13, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
            marginTop: 4, transition: "all 0.2s"
          }}>
            {loading ? "Running Isolation Forest…" : "⚡  Analyze Transaction"}
          </button>
        </div>
      </div>

      {/* ── Right: Results ───────────────────────────────── */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Verdict card */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 24 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>AI Verdict</h2>

          {!result && !loading && (
            <div style={{ border: `1px dashed ${C.border}`, borderRadius: 10,
              padding: 32, textAlign: "center", color: C.muted, fontSize: 13 }}>
              Enter transaction details and click Analyze to get a fraud verdict powered by the Isolation Forest model.
            </div>
          )}

          {loading && (
            <div style={{ border: `1px dashed ${C.accent}44`, borderRadius: 10,
              padding: 32, textAlign: "center", color: C.accent, fontSize: 13 }}>
              🔍 Running anomaly detection…
            </div>
          )}

          {result && !loading && (
            <>
              {/* Score + verdict */}
              <div style={{ display: "flex", alignItems: "center",
                justifyContent: "space-between", marginBottom: 16 }}>
                <div>
                  <span style={{ fontSize: 11, color: C.muted, display: "block", marginBottom: 4 }}>
                    ISOLATION FOREST VERDICT
                  </span>
                  <span style={{
                    fontSize: 22, fontWeight: 800, letterSpacing: 1,
                    color: verdictColor(result.verdict),
                    padding: "4px 14px", borderRadius: 6,
                    background: `${verdictColor(result.verdict)}22`,
                    border: `1px solid ${verdictColor(result.verdict)}44`
                  }}>{result.verdict}</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{ fontSize: 11, color: C.muted, display: "block" }}>ANOMALY SCORE</span>
                  <span style={{ fontSize: 36, fontWeight: 800,
                    color: verdictColor(result.verdict) }}>{result.riskScore}</span>
                  <span style={{ fontSize: 13, color: C.muted }}> / 100</span>
                </div>
              </div>

              {/* Score bar */}
              <div style={{ background: C.border, borderRadius: 99, height: 8,
                overflow: "hidden", marginBottom: 16 }}>
                <div style={{
                  width: `${result.riskScore}%`, height: "100%",
                  background: verdictColor(result.verdict),
                  borderRadius: 99, transition: "width 0.6s ease"
                }} />
              </div>

              {/* Risk factors */}
              {result.riskFactors?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <p style={{ fontSize: 11, color: C.muted, marginBottom: 8,
                    textTransform: "uppercase", letterSpacing: 0.5 }}>Triggered Risk Factors</p>
                  {result.riskFactors.map((f, i) => (
                    <div key={i} style={{ display: "flex", gap: 8, marginBottom: 6,
                      alignItems: "flex-start" }}>
                      <span style={{ color: C.warn, fontSize: 12, marginTop: 1 }}>▲</span>
                      <span style={{ fontSize: 12, color: C.text }}>{f}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Score breakdown */}
              {result.breakdown && (
                <div>
                  <p style={{ fontSize: 11, color: C.muted, marginBottom: 8,
                    textTransform: "uppercase", letterSpacing: 0.5 }}>Score Breakdown</p>
                  {Object.entries(result.breakdown).map(([k, v]) => v > 0 && (
                    <div key={k} style={{ display: "flex", justifyContent: "space-between",
                      fontSize: 12, marginBottom: 4, color: C.muted }}>
                      <span>{k.replace(/([A-Z])/g, " $1").toLowerCase()}</span>
                      <span style={{ color: C.danger, fontWeight: 600 }}>+{v}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* AI Explanation + Genuine Transaction Handler */}
        {result?.aiExplanation && (
          <div style={{ background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 12, padding: 24 }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>
              AI Explanation
            </h3>

            <div style={{ marginBottom: 14 }}>
              <p style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>SUMMARY</p>
              <p style={{ fontSize: 13, color: C.text, lineHeight: 1.6 }}>
                {result.aiExplanation.summary}
              </p>
            </div>

            {/* ── KEY FEATURE: Genuine transaction scenario ─── */}
            <div style={{ background: "#00D4FF11", border: `1px solid ${C.accent}33`,
              borderRadius: 10, padding: 14, marginBottom: 14 }}>
              <p style={{ fontSize: 11, color: C.accent, marginBottom: 6, fontWeight: 700 }}>
                💡 COULD THIS BE GENUINE?
              </p>
              <p style={{ fontSize: 12, color: C.text, lineHeight: 1.6, margin: 0 }}>
                {result.aiExplanation.genuineScenario}
              </p>
            </div>

            <div style={{ background: "#FEB01911", border: `1px solid ${C.warn}33`,
              borderRadius: 10, padding: 14, marginBottom: 14 }}>
              <p style={{ fontSize: 11, color: C.warn, marginBottom: 6, fontWeight: 700 }}>
                📋 ANALYST ACTION
              </p>
              <p style={{ fontSize: 12, color: C.text, lineHeight: 1.6, margin: 0 }}>
                {result.aiExplanation.analystAction}
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 11, color: C.muted }}>AI CONFIDENCE:</span>
              <span style={{
                fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 4,
                background: result.aiExplanation.confidence === "HIGH"
                  ? "#00E39622" : result.aiExplanation.confidence === "MEDIUM"
                  ? "#FEB01922" : "#FF456022",
                color: result.aiExplanation.confidence === "HIGH"
                  ? C.success : result.aiExplanation.confidence === "MEDIUM"
                  ? C.warn : C.danger,
              }}>{result.aiExplanation.confidence}</span>
            </div>
          </div>
        )}

        {/* Model info card */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 12, padding: 20 }}>
          <p style={{ fontSize: 11, color: C.muted, marginBottom: 10,
            textTransform: "uppercase", letterSpacing: 0.5 }}>About the Model</p>
          <p style={{ fontSize: 12, color: C.text, lineHeight: 1.7, margin: 0 }}>
            <strong style={{ color: C.accent }}>Isolation Forest</strong> is an unsupervised anomaly
            detection algorithm. It isolates outliers by randomly partitioning feature space — anomalous
            transactions (fraud) require fewer partitions to isolate than normal ones. This means
            <strong style={{ color: C.text }}> no labeled training data or past transactions are needed</strong>.
            Each UPI transaction is scored independently across 7 weighted parameters totalling 100 points.
            Transactions scoring ≥75 are flagged as FRAUD, 50–74 go to REVIEW, and below 50 are SAFE.
          </p>
        </div>
      </div>
    </div>
  );
}