import { useState } from "react";
import { api } from "../lib/api.js";
import { COLORS, button, buttonGhost, card, h2, input, kicker, page } from "../styles/theme.js";

const TRACK_OPTIONS = [
  { key: "ai_career", label: "AI Career", emoji: "🚀" },
  { key: "commerce", label: "Commerce (Sinemart)", emoji: "💼" },
  { key: "investment", label: "Investment Portfolio", emoji: "📊" },
  { key: "fitness", label: "Fitness", emoji: "🏋️" },
  { key: "stoic", label: "Stoic Practice", emoji: "🧘" },
  { key: "personal_growth", label: "Personal Growth", emoji: "🌱" },
  { key: "mandarin", label: "Mandarin", emoji: "🗣️" },
  { key: "jv_advisory", label: "JV Advisory", emoji: "🤝" },
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const STEPS = [
  { key: "goal", title: "What's your primary goal for the next 90 days?", type: "text" },
  { key: "wake_time", title: "What time do you wake up?", type: "time" },
  { key: "workout_hours_per_week", title: "How many hours/week can you commit to workouts?", type: "number" },
  { key: "track_keys", title: "Which tracks do you want active?", type: "tracks" },
  {
    key: "self_sabotage_pattern",
    title: "What's your self-sabotage pattern?",
    type: "text",
    optional: true,
    note: "This feeds the Intel tab's early-warning flags. It is never shown to other users or exposed in any leaderboard/social feature.",
  },
  { key: "review_day", title: "What day do you want your weekly review?", type: "day" },
];

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    goal: "",
    wake_time: "",
    workout_hours_per_week: "",
    track_keys: [],
    self_sabotage_pattern: "",
    review_day: "Sunday",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const canAdvance =
    current.optional ||
    (current.type === "tracks" ? form.track_keys.length > 0 : String(form[current.key]).trim() !== "");

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const toggleTrack = (key) =>
    setForm((f) => ({
      ...f,
      track_keys: f.track_keys.includes(key)
        ? f.track_keys.filter((k) => k !== key)
        : [...f.track_keys, key],
    }));

  const next = async () => {
    if (!isLast) {
      setStep((s) => s + 1);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await api.post("/auth/onboarding", {
        goal: form.goal,
        wake_time: form.wake_time || null,
        workout_hours_per_week: form.workout_hours_per_week ? Number(form.workout_hours_per_week) : null,
        track_keys: form.track_keys,
        self_sabotage_pattern: form.self_sabotage_pattern || null,
        review_day: form.review_day,
      });
      onComplete();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ ...page, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ ...card, width: 480, padding: "30px 28px" }}>
        <div style={kicker}>
          STEP {step + 1} OF {STEPS.length}
        </div>
        <h2 style={{ ...h2, marginBottom: 6 }}>{current.title}</h2>
        {current.note && (
          <div style={{ fontSize: 12, color: COLORS.textFaint, marginBottom: 14, lineHeight: 1.5 }}>{current.note}</div>
        )}
        {current.optional && !current.note && (
          <div style={{ fontSize: 11.5, color: COLORS.textFaint, marginBottom: 14 }}>(optional)</div>
        )}

        <div style={{ margin: "16px 0" }}>
          {current.type === "text" && (
            <textarea
              autoFocus
              style={{ ...input, minHeight: 90, resize: "vertical" }}
              value={form[current.key]}
              onChange={(e) => set(current.key, e.target.value)}
            />
          )}
          {current.type === "time" && (
            <input
              autoFocus
              type="time"
              style={input}
              value={form.wake_time}
              onChange={(e) => set("wake_time", e.target.value)}
            />
          )}
          {current.type === "number" && (
            <input
              autoFocus
              type="number"
              min="0"
              step="0.5"
              style={input}
              value={form.workout_hours_per_week}
              onChange={(e) => set("workout_hours_per_week", e.target.value)}
            />
          )}
          {current.type === "day" && (
            <select
              style={input}
              value={form.review_day}
              onChange={(e) => set("review_day", e.target.value)}
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          )}
          {current.type === "tracks" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {TRACK_OPTIONS.map((t) => (
                <label
                  key={t.key}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "9px 12px",
                    background: form.track_keys.includes(t.key) ? "#1e1e24" : "#161619",
                    border: `1px solid ${form.track_keys.includes(t.key) ? COLORS.borderStrong : COLORS.border}`,
                    borderRadius: 8, cursor: "pointer", fontSize: 13.5,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={form.track_keys.includes(t.key)}
                    onChange={() => toggleTrack(t.key)}
                  />
                  <span>{t.emoji}</span>
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {error && <div style={{ color: COLORS.red, fontSize: 12.5, marginBottom: 12 }}>{error}</div>}

        <div style={{ display: "flex", gap: 10, justifyContent: "space-between" }}>
          <button
            style={{ ...buttonGhost, visibility: step === 0 ? "hidden" : "visible" }}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            ← Back
          </button>
          <button
            style={{ ...button, opacity: canAdvance ? 1 : 0.4 }}
            disabled={!canAdvance || submitting}
            onClick={next}
          >
            {submitting ? "Saving…" : isLast ? "Finish" : "Next →"}
          </button>
        </div>
      </div>
    </div>
  );
}
