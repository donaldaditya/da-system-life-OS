import { useState } from "react";
import { Link } from "react-router-dom";
import ChartsTab from "../components/ChartsTab.jsx";
import IntelTab from "../components/IntelTab.jsx";
import JournalTab from "../components/JournalTab.jsx";
import TracksTab from "../components/TracksTab.jsx";
import { supabase } from "../lib/supabaseClient.js";
import { COLORS, buttonGhost, h1, kicker, page } from "../styles/theme.js";

const TABS = [
  { id: "tracks", label: "Tracks" },
  { id: "journal", label: "Journal" },
  { id: "charts", label: "Charts" },
  { id: "intel", label: "🧠 Intel" },
];

export default function Dashboard({ profile }) {
  const [tab, setTab] = useState("tracks");

  return (
    <div style={page}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, gap: 16, flexWrap: "wrap" }}>
          <div>
            <div style={kicker}>DA-SYSTEM · LIFE OS</div>
            <h1 style={h1}>Welcome, {profile.display_name}</h1>
            {profile.goal && (
              <div style={{ fontSize: 12.5, color: COLORS.textDim, marginTop: 6 }}>{profile.goal}</div>
            )}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {profile.role === "admin" && (
              <Link to="/admin" style={{ ...buttonGhost, textDecoration: "none", display: "inline-block" }}>
                Admin
              </Link>
            )}
            <button style={buttonGhost} onClick={() => supabase.auth.signOut()}>
              Sign out
            </button>
          </div>
        </header>

        <nav style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: `1px solid ${COLORS.border}` }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                padding: "8px 16px", background: "none", border: "none",
                borderBottom: `2px solid ${tab === t.id ? COLORS.orange : "transparent"}`,
                color: tab === t.id ? COLORS.text : COLORS.textDim,
                fontSize: 12.5, fontWeight: 600, cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div>
          {tab === "tracks" && <TracksTab />}
          {tab === "journal" && <JournalTab />}
          {tab === "charts" && <ChartsTab />}
          {tab === "intel" && <IntelTab />}
        </div>
      </div>
    </div>
  );
}
