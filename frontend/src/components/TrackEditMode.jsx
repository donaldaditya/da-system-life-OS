import { useState } from "react";
import { api } from "../lib/api.js";
import { COLORS, input } from "../styles/theme.js";

const FREQUENCIES = ["daily", "weekly", "custom"];

export function EditableTrackHeader({ track, onSaved }) {
  const [objective, setObjective] = useState(track.objective || "");
  const [m1, setM1] = useState(track.milestone_1 || "");
  const [m2, setM2] = useState(track.milestone_2 || "");
  const [m3, setM3] = useState(track.milestone_3 || "");

  const saveField = async (field, value) => {
    await api.patch(`/tracks/${track.id}`, { [field]: value });
    onSaved?.();
  };

  const fieldStyle = { ...input, minHeight: 46, resize: "vertical", fontSize: 12.5, marginBottom: 8 };

  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 10, color: COLORS.textFaint, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.08em" }}>Objective</div>
      <textarea style={fieldStyle} value={objective} onChange={(e) => setObjective(e.target.value)} onBlur={() => saveField("objective", objective)} />
      <div style={{ display: "flex", gap: 8 }}>
        {[["milestone_1", m1, setM1, "Wk 1-4"], ["milestone_2", m2, setM2, "Wk 5-8"], ["milestone_3", m3, setM3, "Wk 9-12"]].map(
          ([field, val, setter, label]) => (
            <div key={field} style={{ flex: 1 }}>
              <div style={{ fontSize: 10, color: COLORS.textFaint, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</div>
              <textarea
                style={fieldStyle}
                value={val}
                onChange={(e) => setter(e.target.value)}
                onBlur={() => saveField(field, val)}
              />
            </div>
          )
        )}
      </div>
    </div>
  );
}

export function EditableTaskRow({ task, onChanged }) {
  const [label, setLabel] = useState(task.label);
  const [detail, setDetail] = useState(task.detail || "");
  const [url, setUrl] = useState(task.url || "");
  const [frequency, setFrequency] = useState(task.frequency);

  const save = async (fields) => {
    await api.patch(`/tasks/${task.id}`, fields);
    onChanged?.();
  };

  const remove = async () => {
    if (!confirm(`Delete task "${task.label}"?`)) return;
    await api.delete(`/tasks/${task.id}`);
    onChanged?.();
  };

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${COLORS.border}` }}>
      <input style={{ ...input, flex: 2 }} value={label} onChange={(e) => setLabel(e.target.value)} onBlur={() => save({ label })} />
      <input style={{ ...input, flex: 2 }} placeholder="detail" value={detail} onChange={(e) => setDetail(e.target.value)} onBlur={() => save({ detail })} />
      <input style={{ ...input, flex: 2 }} placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} onBlur={() => save({ url })} />
      <select style={{ ...input, flex: 1 }} value={frequency} onChange={(e) => { setFrequency(e.target.value); save({ frequency: e.target.value }); }}>
        {FREQUENCIES.map((f) => (
          <option key={f} value={f}>{f}</option>
        ))}
      </select>
      <button onClick={remove} style={{ background: "none", border: "none", color: COLORS.red, fontSize: 18, cursor: "pointer", padding: "0 4px" }}>
        ×
      </button>
    </div>
  );
}

export function AddTaskRow({ trackId, onAdded }) {
  const [label, setLabel] = useState("");

  const add = async () => {
    if (!label.trim()) return;
    await api.post(`/tracks/${trackId}/tasks`, { label, frequency: "daily" });
    setLabel("");
    onAdded?.();
  };

  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "8px 0" }}>
      <input
        style={{ ...input, flex: 1 }}
        placeholder="+ Add task"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
      />
      <button onClick={add} style={{ background: "none", border: `1px dashed ${COLORS.borderStrong}`, borderRadius: 6, color: COLORS.textDim, padding: "6px 12px", cursor: "pointer" }}>
        Add
      </button>
    </div>
  );
}
