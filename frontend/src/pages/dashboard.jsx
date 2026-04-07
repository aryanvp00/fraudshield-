// ============================================================
// FILE: frontend/src/pages/Dashboard.jsx
// Main dashboard — live data from MongoDB via API + WebSocket
// ============================================================

import { useState, useEffect, useRef } from "react";
import io from "socket.io-client";
import TransactionTable from "../components/TransactionTable";
import StatCard         from "../components/StatCard";
import MLModel          from "./MLModel";

const C = {
  bg: "#0A0E1A", surface: "#111827", card: "#161D2E",
  border: "#1E2D47", accent: "#00D4FF", accentGlow: "#00D4FF22",
  danger: "#FF4560", success: "#00E396", warn: "#FEB019",
  text: "#E2E8F0", muted: "#64748B",
};

const NAV = ["Dashboard", "Transactions", "ML Analyze", "Settings"];

export default function Dashboard({ token, user, onLogout }) {
  const [active,       setActive]       = useState("Dashboard");
  const [stats,        setStats]        = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [filter,       setFilter]       = useState("ALL");
  const [pulse,        setPulse]        = useState(false);
  const [selected,     setSelected]     = useState(null);
  const socketRef = useRef(null);

  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` };

  // ── Fetch stats ────────────────────────────────────────────
  const fetchStats = async () => {
    try {
      const res  = await fetch("/api/stats", { headers });
      const data = await res.json();
      if (data.success) setStats(data.data);
    } catch {}
  };

  // ── Fetch transactions ─────────────────────────────────────
  const fetchTransactions = async (statusFilter) => {
    try {
      const url  = statusFilter && statusFilter !== "ALL"
        ? `/api/transactions?status=${statusFilter}&limit=30`
        : `/api/transactions?limit=30`;
      const res  = await fetch(url, { headers });
      const data = await res.json();
      if (data.success) setTransactions(data.data);
    } catch {}
  };

  useEffect(() => {
    fetchStats();
    fetchTransactions();

    // ── WebSocket for live feed ──────────────────────────────
    socketRef.current = io("http://localhost:5000");
    socketRef.current.on("new_transaction", (txn) => {
      setTransactions(prev => [txn, ...prev.slice(0, 29)]);
      setPulse(true);
      setTimeout(() => setPulse(false), 600);
      fetchStats();
    });

    return () => socketRef.current?.disconnect();
  }, []);

  useEffect(() => { fetchTransactions(filter); }, [filter]);

  // ── Update transaction status ──────────────────────────────
  const updateStatus = async (id, status) => {
    try {
      await fetch(`/api/transactions/${id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status })
      });
      fetchTransactions(filter);
      fetchStats();
      setSelected(null);
    } catch {}
  };

  const formatINR = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

  return (
    <div style={{ fontFamily: "'Space Grotesk', sans-serif", background: C.bg,
      minHeight: "100vh", display: "flex", color: C.text }}>

      {/* Sidebar */}
      <div style={{ width: 220, background: C.surface, borderRight: `1px solid ${C.border}`,
        display: "flex", flexDirection: "column", flexShrink: 0, position: "sticky", top: 0, height: "100vh" }}>
        <div style={{ padding: "22px 20px 16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8,
              background: `linear-gradient(135deg, ${C.accent}, #775DD0)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 14, fontWeight: 800, color: "#0A0E1A" }}>FS</div>
            <span style={{ fontWeight: 800, fontSize: 16 }}>FraudShield</span>
          </div>
          <div style={{ fontSize: 10, color: C.muted, marginTop: 5, letterSpacing: 1 }}>
            UPI FRAUD DETECTION
          </div>
        </div>

        <nav style={{ padding: "8px 12px", flex: 1 }}>
          {NAV.map(item => (
            <button key={item} onClick={() => setActive(item)} style={{
              width: "100%", textAlign: "left", padding: "10px 12px",
              borderRadius: 8, border: "none", cursor: "pointer", marginBottom: 2,
              fontSize: 13, fontWeight: active === item ? 600 : 400,
              background: active === item ? C.accentGlow : "transparent",
              color: active === item ? C.accent : C.muted, transition: "all 0.15s"
            }}>{item}</button>
          ))}
        </nav>

        <div style={{ padding: "16px 20px", borderTop: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 12, fontWeight: 600 }}>{user?.name || "Analyst"}</div>
          <div style={{ fontSize: 10, color: C.muted, marginBottom: 10 }}>{user?.role}</div>
          <button onClick={onLogout} style={{
            fontSize: 11, color: C.danger, background: "none", border: "none", cursor: "pointer", padding: 0
          }}>Sign out</button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, padding: "24px 28px", overflowY: "auto" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between",
          alignItems: "center", marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>{active}</h1>
            <p style={{ fontSize: 12, color: C.muted, margin: "4px 0 0" }}>
              {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6,
            background: C.card, border: `1px solid ${C.border}`,
            padding: "7px 14px", borderRadius: 8, fontSize: 12 }}>
            <div style={{ width: 7, height: 7, borderRadius: "50%", background: C.success,
              boxShadow: pulse ? `0 0 8px ${C.success}` : "none", transition: "box-shadow 0.3s" }} />
            <span style={{ color: C.muted }}>Live</span>
          </div>
        </div>

        {/* Dashboard View */}
        {(active === "Dashboard" || active === "Transactions") && (
          <>
            {/* Stats Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 24 }}>
              <StatCard label="Transactions Today"  value={stats?.totalToday?.toLocaleString("en-IN") || "–"} color={C.accent} />
              <StatCard label="Flagged as Fraud"    value={stats?.fraudCount?.toLocaleString("en-IN") || "–"} color={C.danger} />
              <StatCard label="Under Review"        value={stats?.reviewCount?.toLocaleString("en-IN") || "–"} color={C.warn} />
              <StatCard label="Detection Rate"      value={stats ? `${stats.detectionRate}%` : "–"} color={C.success} />
            </div>

            {/* Filter + Table */}
            <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>Live UPI Transaction Feed</span>
                <div style={{ display: "flex", gap: 8 }}>
                  {["ALL", "FRAUD", "REVIEW", "SAFE"].map(f => (
                    <button key={f} onClick={() => setFilter(f)} style={{
                      padding: "5px 12px", borderRadius: 6, fontSize: 11, fontWeight: 600,
                      border: `1px solid ${filter === f ? C.accent : C.border}`,
                      background: filter === f ? C.accentGlow : "transparent",
                      color: filter === f ? C.accent : C.muted, cursor: "pointer"
                    }}>{f}</button>
                  ))}
                </div>
              </div>
              <TransactionTable
                transactions={transactions}
                onSelect={setSelected}
                formatINR={formatINR}
              />
            </div>
          </>
        )}

        {/* ML Analyze View */}
        {active === "ML Analyze" && <MLModel token={token} />}

        {/* Settings View */}
        {active === "Settings" && (
          <div style={{ background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 12, padding: 28, maxWidth: 480 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>System Settings</h2>
            <p style={{ fontSize: 12, color: C.muted, marginBottom: 24 }}>
              Adjust fraud detection thresholds.
            </p>
            {[
              { label: "Fraud Score Threshold", val: 75 },
              { label: "Review Zone Threshold", val: 50 },
              { label: "Max Amount Safe Limit (₹)", val: 10000 },
            ].map(({ label, val }) => (
              <div key={label} style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <label style={{ fontSize: 13, color: C.text }}>{label}</label>
                  <span style={{ fontSize: 13, color: C.accent, fontWeight: 600 }}>{val}</span>
                </div>
                <input type="range" min={0} max={100} defaultValue={val}
                  style={{ width: "100%", accentColor: C.accent }} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transaction Inspector Modal */}
      {selected && (
        <div onClick={() => setSelected(null)} style={{
          position: "fixed", inset: 0, background: "#000000AA", zIndex: 999,
          display: "flex", alignItems: "center", justifyContent: "center"
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 16, padding: 28, width: 400, maxWidth: "90%"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
              <span style={{ fontWeight: 700 }}>Transaction Details</span>
              <button onClick={() => setSelected(null)} style={{
                background: "none", border: "none", color: C.muted, fontSize: 20, cursor: "pointer"
              }}>×</button>
            </div>
            {[
              ["UPI ID",      selected.upiId],
              ["Receiver",    selected.receiverUpiId],
              ["Platform",    selected.platform],
              ["Amount",      formatINR(selected.amountINR)],
              ["Category",    selected.merchantCategory],
              ["State",       selected.state],
              ["Risk Score",  `${selected.riskScore} / 100`],
              ["Status",      selected.status],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between",
                borderBottom: `1px solid ${C.border}`, padding: "8px 0", fontSize: 13 }}>
                <span style={{ color: C.muted }}>{k}</span>
                <span style={{ fontWeight: 600 }}>{v}</span>
              </div>
            ))}
            {selected.riskFactors?.length > 0 && (
              <div style={{ marginTop: 14 }}>
                <p style={{ fontSize: 11, color: C.muted, marginBottom: 6 }}>RISK FACTORS</p>
                {selected.riskFactors.map((f, i) => (
                  <div key={i} style={{ fontSize: 12, color: C.warn, marginBottom: 4 }}>› {f}</div>
                ))}
              </div>
            )}
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button onClick={() => updateStatus(selected._id, "FRAUD")} style={{
                flex: 1, padding: "10px 0", borderRadius: 8,
                border: `1px solid ${C.danger}44`, background: "#FF456022",
                color: C.danger, fontSize: 12, fontWeight: 700, cursor: "pointer"
              }}>Mark Fraud</button>
              <button onClick={() => updateStatus(selected._id, "SAFE")} style={{
                flex: 1, padding: "10px 0", borderRadius: 8,
                border: `1px solid ${C.success}44`, background: "#00E39611",
                color: C.success, fontSize: 12, fontWeight: 700, cursor: "pointer"
              }}>Mark Safe</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}