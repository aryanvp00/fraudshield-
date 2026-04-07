// ============================================================
// FILE: frontend/src/components/StatCard.jsx
// ============================================================
export function StatCard({ label, value, color }) {
    return (
      <div style={{
        background: "#161D2E", border: "1px solid #1E2D47",
        borderRadius: 12, padding: "18px 22px",
      }}>
        <div style={{ fontSize: 11, color: "#64748B", textTransform: "uppercase",
          letterSpacing: 1, marginBottom: 8 }}>{label}</div>
        <div style={{ fontSize: 26, fontWeight: 700, color: color || "#E2E8F0" }}>{value}</div>
      </div>
    );
  }
  export default StatCard;