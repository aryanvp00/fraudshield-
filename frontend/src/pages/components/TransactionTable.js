// ============================================================
// FILE: frontend/src/components/TransactionTable.jsx
// Live UPI transaction table with INR formatting
// ============================================================

import RiskBadge from "./RiskBadge";

const C = { border: "#1E2D47", muted: "#64748B", text: "#E2E8F0",
            accent: "#00D4FF", surface: "#111827", warn: "#FEB019" };

export default function TransactionTable({ transactions, onSelect, formatINR }) {
  if (!transactions || transactions.length === 0) {
    return (
      <div style={{ padding: "40px 0", textAlign: "center", color: C.muted, fontSize: 13 }}>
        No transactions yet. Start the backend server to see live data.
      </div>
    );
  }

  const RiskBar = ({ value }) => {
    const color = value >= 75 ? "#FF4560" : value >= 50 ? "#FEB019" : "#00E396";
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div style={{ width: 60, background: C.border, borderRadius: 99, height: 4, overflow: "hidden" }}>
          <div style={{ width: `${value}%`, height: "100%", background: color, borderRadius: 99 }} />
        </div>
        <span style={{ fontSize: 11, color, minWidth: 24, fontWeight: 600 }}>{value}</span>
      </div>
    );
  };

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: `1px solid ${C.border}` }}>
            {["Txn ID", "UPI ID", "Platform", "Amount (₹)", "Category",
              "State", "Risk", "Status", ""].map(h => (
              <th key={h} style={{ padding: "8px 10px", textAlign: "left",
                fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 1 }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {transactions.map((t, i) => (
            <tr key={t._id || t.txnId + i}
              style={{ borderBottom: `1px solid ${C.border}22`, cursor: "pointer", transition: "background 0.15s" }}
              onMouseEnter={e => e.currentTarget.style.background = C.surface}
              onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              onClick={() => onSelect(t)}>
              <td style={{ padding: "10px", fontSize: 11, color: C.accent, fontFamily: "monospace" }}>
                {t.txnId?.slice(0, 12)}
              </td>
              <td style={{ padding: "10px", fontSize: 12, color: C.muted }}>
                {t.upiId || "–"}
              </td>
              <td style={{ padding: "10px", fontSize: 12 }}>{t.platform}</td>
              <td style={{ padding: "10px", fontSize: 13, fontWeight: 700 }}>
                {formatINR ? formatINR(t.amountINR) : `₹${t.amountINR}`}
              </td>
              <td style={{ padding: "10px", fontSize: 12, color: C.muted }}>
                {t.merchantCategory}
              </td>
              <td style={{ padding: "10px", fontSize: 12, color: C.muted }}>
                {t.state || "–"}
              </td>
              <td style={{ padding: "10px", minWidth: 90 }}>
                <RiskBar value={t.riskScore || 0} />
              </td>
              <td style={{ padding: "10px" }}>
                <RiskBadge status={t.status} />
              </td>
              <td style={{ padding: "10px", fontSize: 12, color: C.muted }}>›</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}