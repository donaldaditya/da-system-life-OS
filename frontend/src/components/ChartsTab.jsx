import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../lib/api.js";
import { COLORS, card, h2 } from "../styles/theme.js";

function barColor(pct) {
  if (pct >= 70) return COLORS.greenBright;
  if (pct >= 40) return COLORS.amber;
  return "#6a6a70";
}

export default function ChartsTab() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/tasks/completion?range=30d").then(setData);
  }, []);

  if (!data) return <div style={{ color: COLORS.textDim, fontSize: 13 }}>Loading charts…</div>;

  const trackColors = [COLORS.orange, COLORS.green, COLORS.blue, COLORS.purple, COLORS.amber];
  const weeklyByWeek = data.per_track_weekly[0]?.weeks.map((w) => w.week) || [];
  const weeklyData = weeklyByWeek.map((week, i) => {
    const row = { week };
    data.per_track_weekly.forEach((t) => {
      row[t.label] = t.weeks[i]?.pct ?? 0;
    });
    return row;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
          <div style={h2}>Last 30 days</div>
          <div style={{ fontSize: 12.5, color: COLORS.textDim }}>
            7-day avg: <b style={{ color: COLORS.text }}>{data.rolling_7day}%</b>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={data.daily}>
            <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 9, fill: COLORS.textFaint }} tickFormatter={(d) => d.slice(5)} interval={4} />
            <YAxis tick={{ fontSize: 10, fill: COLORS.textFaint }} domain={[0, 100]} />
            <Tooltip contentStyle={{ background: COLORS.cardAlt, border: `1px solid ${COLORS.border}`, fontSize: 12 }} />
            <Bar dataKey="pct" radius={[3, 3, 0, 0]}>
              {data.daily.map((d, i) => (
                <Cell key={i} fill={barColor(d.pct)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={card}>
        <div style={{ ...h2, marginBottom: 14 }}>Per-track, last 4 weeks</div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={weeklyData}>
            <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} vertical={false} />
            <XAxis dataKey="week" tick={{ fontSize: 10, fill: COLORS.textFaint }} />
            <YAxis tick={{ fontSize: 10, fill: COLORS.textFaint }} domain={[0, 100]} />
            <Tooltip contentStyle={{ background: COLORS.cardAlt, border: `1px solid ${COLORS.border}`, fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {data.per_track_weekly.map((t, i) => (
              <Bar key={t.track_id} dataKey={t.label} fill={trackColors[i % trackColors.length]} radius={[3, 3, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
