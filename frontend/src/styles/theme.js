// Shared visual language, lifted from the original career_strategy_dashboard.jsx /
// pipeline_tracker.jsx / LifeOS_Intelligence.jsx components — dark canvas,
// Inter + Space Grotesk, orange/green/blue-purple accent triad.

export const COLORS = {
  bg: "#0d0d0f",
  card: "#131316",
  cardAlt: "#141418",
  border: "#222228",
  borderStrong: "#3a3a42",
  text: "#e9e9ec",
  textDim: "#9a9aa2",
  textFaint: "#6a6a70",
  orange: "#E8613C",
  green: "#3A8C6E",
  greenBright: "#4CAF82",
  blue: "#5B6BB0",
  purple: "#7C6FCD",
  amber: "#d4a843",
  amberBright: "#E8B84B",
  red: "#E07B54",
};

export const FONTS_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;700;800&display=swap');
  * { box-sizing: border-box; }
  body { margin: 0; }
`;

export const page = {
  background: COLORS.bg,
  minHeight: "100vh",
  padding: "28px 24px 60px",
  fontFamily: "'Inter', system-ui, sans-serif",
  color: COLORS.text,
};

export const card = {
  background: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 10,
  padding: "16px 18px",
};

export const h1 = {
  fontSize: 28,
  fontWeight: 700,
  margin: 0,
  letterSpacing: "-0.02em",
  fontFamily: "'Space Grotesk', sans-serif",
};

export const h2 = {
  fontSize: 18,
  fontWeight: 700,
  margin: "0 0 8px",
  fontFamily: "'Space Grotesk', sans-serif",
};

export const kicker = {
  fontSize: 10,
  letterSpacing: "0.22em",
  color: COLORS.textFaint,
  fontWeight: 700,
  marginBottom: 6,
};

export const button = {
  padding: "8px 16px",
  background: COLORS.orange,
  border: "none",
  borderRadius: 8,
  color: "#fff",
  fontSize: 13,
  fontWeight: 700,
  cursor: "pointer",
  fontFamily: "'Space Grotesk', sans-serif",
};

export const buttonGhost = {
  padding: "7px 14px",
  background: COLORS.card,
  border: `1px solid ${COLORS.border}`,
  borderRadius: 8,
  color: COLORS.textDim,
  fontSize: 12.5,
  fontWeight: 600,
  cursor: "pointer",
};

export const input = {
  background: "#161619",
  border: `1px solid ${COLORS.borderStrong}`,
  borderRadius: 6,
  color: "inherit",
  font: "inherit",
  padding: "8px 10px",
  width: "100%",
  outline: "none",
};
