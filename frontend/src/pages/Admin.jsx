import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { COLORS, buttonGhost, card, h1, kicker, page } from "../styles/theme.js";

export default function Admin() {
  const [users, setUsers] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    api.get("/admin/users").then(setUsers);
  }, []);

  useEffect(() => {
    if (!selected) {
      setDetail(null);
      return;
    }
    api.get(`/admin/users/${selected}`).then(setDetail);
  }, [selected]);

  return (
    <div style={page}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <div>
            <div style={kicker}>DA-SYSTEM · ADMIN</div>
            <h1 style={h1}>All users</h1>
          </div>
          <Link to="/" style={{ ...buttonGhost, textDecoration: "none", display: "inline-block" }}>
            ← Back to dashboard
          </Link>
        </header>

        {!users && <div style={{ color: COLORS.textDim }}>Loading…</div>}

        {users && !selected && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {users.map((u) => (
              <div
                key={u.id}
                onClick={() => setSelected(u.id)}
                style={{ ...card, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    {u.display_name} {u.role === "admin" && <span style={{ color: COLORS.orange, fontSize: 10 }}>ADMIN</span>}
                  </div>
                  <div style={{ fontSize: 11.5, color: COLORS.textFaint }}>
                    @{u.username || "—"} · {u.onboarded ? "onboarded" : "not onboarded"} · last active {u.last_active || "never"}
                  </div>
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color: u.completion_7day >= 70 ? COLORS.greenBright : u.completion_7day >= 40 ? COLORS.amber : COLORS.textFaint }}>
                  {u.completion_7day}%
                </div>
              </div>
            ))}
          </div>
        )}

        {selected && (
          <div>
            <button style={{ ...buttonGhost, marginBottom: 16 }} onClick={() => setSelected(null)}>
              ← All users
            </button>
            {!detail && <div style={{ color: COLORS.textDim }}>Loading…</div>}
            {detail && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={card}>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{detail.profile.display_name}</div>
                  <div style={{ fontSize: 12.5, color: COLORS.textDim, marginTop: 4 }}>{detail.profile.goal}</div>
                </div>
                {detail.tracks.map((t) => (
                  <div key={t.id} style={card}>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>{t.emoji} {t.label}</div>
                    <div style={{ fontSize: 12, color: COLORS.textDim, marginBottom: 8 }}>{t.objective}</div>
                    {t.tasks.map((tk) => (
                      <div key={tk.id} style={{ fontSize: 12.5, color: COLORS.textDim, padding: "4px 0" }}>
                        · {tk.label}
                      </div>
                    ))}
                  </div>
                ))}
                <div style={card}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>Recent journal</div>
                  {detail.journal.map((j) => (
                    <div key={j.id} style={{ fontSize: 12, color: COLORS.textDim, marginBottom: 8 }}>
                      <b style={{ color: COLORS.text }}>{j.entry_date}</b> — {j.reflection || j.wins || j.trigger_log || "—"}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
