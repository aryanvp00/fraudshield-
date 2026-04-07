// ============================================================
// FILE: frontend/src/components/RiskBadge.jsx
// ============================================================
export function RiskBadge({ status }) {
    const map = {
      FRAUD:  { bg: "#FF456022", color: "#FF4560", border: "#FF456044" },
      REVIEW: { bg: "#FEB01922", color: "#FEB019", border: "#FEB01944" },
      SAFE:   { bg: "#00E39622", color: "#00E396", border: "#00E39644" },
    };
    const s = map[status] || map.SAFE;
    return (
      <span style={{
        background: s.bg, color: s.color, border: `1px solid ${s.border}`,
        fontSize: 10, fontWeight: 700, letterSpacing: 1,
        padding: "3px 8px", borderRadius: 4,
      }}>{status}</span>
    );
  }
  export default RiskBadge;