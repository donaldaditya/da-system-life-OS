import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { COLORS, card } from "../styles/theme.js";
import { AddTaskRow, EditableTaskRow, EditableTrackHeader } from "./TrackEditMode.jsx";

const todayKey = () => new Date().toISOString().split("T")[0];

export default function TracksTab() {
  const [tracks, setTracks] = useState(null);
  const [logs, setLogs] = useState({}); // task_id -> done
  const [editMode, setEditMode] = useState(false);

  const load = async () => {
    const [tracksData, logsData] = await Promise.all([
      api.get("/tracks"),
      api.get(`/task_logs?log_date=${todayKey()}`),
    ]);
    setTracks(tracksData.sort((a, b) => a.sort_order - b.sort_order));
    setLogs(Object.fromEntries(logsData.map((l) => [l.task_id, l.done])));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleTask = async (taskId) => {
    const done = !logs[taskId];
    setLogs((l) => ({ ...l, [taskId]: done }));
    await api.put("/task_logs", { task_id: taskId, log_date: todayKey(), done });
  };

  if (!tracks) return <div style={{ color: COLORS.textDim, fontSize: 13 }}>Loading tracks…</div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: COLORS.textDim, cursor: "pointer" }}>
          <input type="checkbox" checked={editMode} onChange={(e) => setEditMode(e.target.checked)} />
          Edit mode
        </label>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {tracks.map((track) => {
          const tasks = [...track.tasks].sort((a, b) => a.sort_order - b.sort_order);
          const doneCount = tasks.filter((t) => logs[t.id]).length;

          return (
            <div key={track.id} style={{ ...card, borderLeft: `3px solid ${COLORS.orange}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif" }}>
                    {track.emoji} {track.label}
                  </div>
                  {!editMode && track.objective && (
                    <div style={{ fontSize: 12, color: COLORS.textDim, marginTop: 3 }}>{track.objective}</div>
                  )}
                </div>
                <div style={{ fontSize: 12, color: COLORS.textFaint }}>{doneCount}/{tasks.length} today</div>
              </div>

              {editMode && <EditableTrackHeader track={track} onSaved={load} />}

              <div style={{ marginTop: 8 }}>
                {editMode
                  ? tasks.map((task) => <EditableTaskRow key={task.id} task={task} onChanged={load} />)
                  : tasks.map((task) => (
                      <label
                        key={task.id}
                        style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: `1px solid ${COLORS.border}`, cursor: "pointer" }}
                      >
                        <input type="checkbox" checked={!!logs[task.id]} onChange={() => toggleTask(task.id)} />
                        <span style={{ fontSize: 13, color: logs[task.id] ? COLORS.textFaint : COLORS.text, textDecoration: logs[task.id] ? "line-through" : "none" }}>
                          {task.label}
                        </span>
                        {task.detail && <span style={{ fontSize: 11.5, color: COLORS.textFaint }}>— {task.detail}</span>}
                        {task.url && (
                          <a href={task.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11.5, color: COLORS.blue, marginLeft: "auto" }}>
                            ↗ open
                          </a>
                        )}
                      </label>
                    ))}
                {editMode && <AddTaskRow trackId={track.id} onAdded={load} />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
