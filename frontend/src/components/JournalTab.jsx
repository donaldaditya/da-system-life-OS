import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { COLORS, card, input } from "../styles/theme.js";

const todayKey = () => new Date().toISOString().split("T")[0];

const FIELDS = [
  { key: "trigger_log", label: "Trigger log" },
  { key: "wins", label: "Wins" },
  { key: "reflection", label: "Reflection" },
];

export default function JournalTab() {
  const [form, setForm] = useState({ trigger_log: "", wins: "", reflection: "" });
  const [recent, setRecent] = useState([]);
  const [saved, setSaved] = useState(false);

  const loadRecent = () => api.get("/journal?limit=5").then(setRecent);

  useEffect(() => {
    api.get("/journal?limit=5").then((entries) => {
      setRecent(entries);
      const today = entries.find((e) => e.entry_date === todayKey());
      if (today) setForm({ trigger_log: today.trigger_log || "", wins: today.wins || "", reflection: today.reflection || "" });
    });
  }, []);

  const save = async (fields) => {
    await api.put("/journal", { entry_date: todayKey(), ...form, ...fields });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
    loadRecent();
  };

  const onBlur = (key) => save({ [key]: form[key] });

  return (
    <div>
      <div style={{ ...card, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontSize: 15, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif" }}>Today — {todayKey()}</div>
          {saved && <div style={{ fontSize: 11, color: COLORS.green }}>Saved</div>}
        </div>
        {FIELDS.map(({ key, label }) => (
          <div key={key} style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 10, color: COLORS.textFaint, marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</div>
            <textarea
              style={{ ...input, minHeight: 70, resize: "vertical" }}
              value={form[key]}
              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              onBlur={() => onBlur(key)}
            />
          </div>
        ))}
      </div>

      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10, fontFamily: "'Space Grotesk', sans-serif" }}>Last 5 entries</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {recent.filter((e) => e.entry_date !== todayKey()).map((e) => (
          <div key={e.id} style={card}>
            <div style={{ fontSize: 11.5, color: COLORS.textFaint, marginBottom: 6 }}>{e.entry_date}</div>
            {e.wins && <div style={{ fontSize: 12.5, color: COLORS.textDim, marginBottom: 4 }}><b style={{ color: COLORS.text }}>Wins:</b> {e.wins}</div>}
            {e.trigger_log && <div style={{ fontSize: 12.5, color: COLORS.textDim, marginBottom: 4 }}><b style={{ color: COLORS.text }}>Trigger:</b> {e.trigger_log}</div>}
            {e.reflection && <div style={{ fontSize: 12.5, color: COLORS.textDim }}><b style={{ color: COLORS.text }}>Reflection:</b> {e.reflection}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
