// ============================================================
// FILE: frontend/src/pages/Login.jsx
// Login page with UPI-India themed design
// ============================================================

import { useState } from "react";

const C = {
  bg: "#0A0E1A", surface: "#111827", card: "#161D2E",
  border: "#1E2D47", accent: "#00D4FF", danger: "#FF4560",
  text: "#E2E8F0", muted: "#64748B"
};

export default function Login({ onLogin }) {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  const handleSubmit = async () => {
    if (!email || !password) {
      setError("Please enter email and password");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res  = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success) {
        onLogin(data.token, data.user);
      } else {
        setError(data.message || "Login failed");
      }
    } catch {
      setError("Cannot connect to server. Is the backend running?");
    }
    setLoading(false);
  };

  const inp = {
    background: C.surface, border: `1px solid ${C.border}`,
    borderRadius: 8, padding: "10px 14px", color: C.text,
    fontSize: 14, width: "100%", outline: "none", boxSizing: "border-box"
  };

  return (
    <div style={{ background: C.bg, minHeight: "100vh", display: "flex",
      alignItems: "center", justifyContent: "center", fontFamily: "'Space Grotesk', sans-serif" }}>
      <div style={{ background: C.card, border: `1px solid ${C.border}`,
        borderRadius: 16, padding: "40px 36px", width: 360, maxWidth: "90%" }}>

        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12,
            background: `linear-gradient(135deg, ${C.accent}, #775DD0)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 20, fontWeight: 800, color: "#0A0E1A", margin: "0 auto 12px" }}>FS</div>
          <h1 style={{ color: C.text, fontSize: 20, fontWeight: 700, margin: 0 }}>FraudShield</h1>
          <p style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>UPI Fraud Detection System</p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ fontSize: 11, color: C.muted, display: "block", marginBottom: 5 }}>
              EMAIL ADDRESS
            </label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="analyst@bank.com" style={inp} />
          </div>
          <div>
            <label style={{ fontSize: 11, color: C.muted, display: "block", marginBottom: 5 }}>
              PASSWORD
            </label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" style={inp}
              onKeyDown={e => e.key === "Enter" && handleSubmit()} />
          </div>

          {error && (
            <p style={{ color: C.danger, fontSize: 12, margin: 0, textAlign: "center" }}>{error}</p>
          )}

          <button onClick={handleSubmit} disabled={loading} style={{
            padding: "11px 0", borderRadius: 8, border: "none",
            background: loading ? C.border : C.accent,
            color: loading ? C.muted : "#0A0E1A",
            fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
            marginTop: 4, transition: "all 0.2s"
          }}>
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </div>

        <p style={{ color: C.muted, fontSize: 11, textAlign: "center", marginTop: 20 }}>
          Project 103 — Real-Time Fraud Detection in Financial Transactions
        </p>
      </div>
    </div>
  );
}