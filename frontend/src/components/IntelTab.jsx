import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { COLORS } from "../styles/theme.js";

const statusColor = { green: COLORS.greenBright, amber: COLORS.amberBright, red: COLORS.red };
const statusBg = { green: `${COLORS.greenBright}15`, amber: `${COLORS.amberBright}15`, red: `${COLORS.red}15` };

export default function IntelTab() {
  const [intel, setIntel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchIntel = async (forceRefresh = false) => {
    setLoading(true);
    setError("");
    try {
      const data = forceRefresh ? await api.post("/intel/refresh") : await api.post("/intel/generate");
      setIntel(data);
    } catch (e) {
      setError("Failed to fetch intel: " + e.message);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchIntel();
  }, []);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div style={{ fontWeight: 800, fontSize: 15, color: COLORS.text }}>Daily Intel</div>
        <button
          onClick={() => fetchIntel(true)}
          disabled={loading}
          style={{
            background: loading ? "#1e1e28" : `${COLORS.purple}22`,
            border: `1px solid ${COLORS.purple}44`,
            borderRadius: 8, padding: "7px 14px",
            color: loading ? "#555" : "#c8bfff",
            fontWeight: 700, fontSize: 12, cursor: loading ? "default" : "pointer", fontFamily: "inherit",
          }}
        >
          {loading ? "Analyzing…" : "↻ Refresh"}
        </button>
      </div>

      {error && (
        <div style={{ padding: "10px 14px", background: "#1a1010", borderRadius: 10, border: `1px solid ${COLORS.red}40`, marginBottom: 14, fontSize: 12, color: "#ff8888" }}>
          {error}
        </div>
      )}

      {loading && !intel && (
        <div style={{ padding: 40, textAlign: "center", color: "#3a3a4a", fontSize: 13 }}>
          Analyzing your tracks, Whoop data, and journal…
        </div>
      )}

      {intel && (
        <>
          <div style={{ padding: "14px 16px", background: "linear-gradient(135deg, #11112a, #0a0a14)", borderRadius: 12, border: "1px solid #2a2a4a", marginBottom: 14 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", lineHeight: 1.5 }}>{intel.headline}</div>
          </div>

          {intel.whoopIntel && (
            <div style={{ padding: "12px 14px", background: "#14141e", borderRadius: 10, border: `1px solid ${COLORS.red}28`, marginBottom: 14, display: "flex", gap: 10 }}>
              <span style={{ fontSize: 18 }}>⌚</span>
              <div style={{ fontSize: 13, color: "#bbb", lineHeight: 1.6 }}>{intel.whoopIntel}</div>
            </div>
          )}

          {intel.alerts?.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              {intel.alerts.map((alert, i) => (
                <div key={i} style={{ padding: "10px 14px", background: "#1a1010", borderRadius: 10, border: `1px solid ${COLORS.red}35`, marginBottom: 7, display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <span style={{ color: COLORS.red, fontSize: 16, flexShrink: 0 }}>⚠</span>
                  <span style={{ fontSize: 13, color: "#ffb088", lineHeight: 1.5 }}>{alert}</span>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            {intel.tracks?.map((t) => (
              <div key={t.id} style={{
                padding: "13px 14px", borderRadius: 12, marginBottom: 8,
                background: statusBg[t.status] || "#141418",
                border: `1px solid ${(statusColor[t.status] || "#888")}35`,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span style={{ fontSize: 17 }}>{t.emoji}</span>
                  <span style={{ fontWeight: 700, color: statusColor[t.status] || "#888", fontSize: 13 }}>{t.label}</span>
                  <span style={{ marginLeft: "auto", width: 8, height: 8, borderRadius: "50%", background: statusColor[t.status] || "#888", flexShrink: 0 }} />
                </div>
                <div style={{ fontSize: 13, color: "#bbb", lineHeight: 1.6, marginBottom: 8 }}>{t.insight}</div>
                <div style={{ fontSize: 12, color: statusColor[t.status] || "#888", fontWeight: 700, display: "flex", gap: 6, alignItems: "flex-start" }}>
                  <span style={{ flexShrink: 0 }}>→</span>
                  <span>{t.action}</span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ padding: "12px 14px", background: "#141420", borderRadius: 10, border: `1px solid ${COLORS.purple}28` }}>
            <div style={{ color: COLORS.purple, fontSize: 10, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 6 }}>North Star</div>
            <div style={{ fontSize: 13, color: "#bbb", lineHeight: 1.5 }}>{intel.northStar}</div>
          </div>
        </>
      )}
    </div>
  );
}
