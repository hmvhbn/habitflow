import React from "react";
import Icon from "../components/Icon.jsx";
import { SectionHead } from "../components/common.jsx";

const HEAT_TONES = ["var(--line)", "#E4D9BC", "#D6C394", "#C2A868", "#A88A45"];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function trailingMonthLabels() {
  const now = new Date();
  const startMonth = now.getMonth() - 11;
  return Array.from({ length: 12 }, (_, i) => SHORT_MONTHS[((startMonth + i) % 12 + 12) % 12]);
}

function Ring({ pct, size = 132, stroke = 11, color = "var(--pine)" }) {
  const r = (size - stroke) / 2 - 3;
  const circ = 2 * Math.PI * r;
  const off = circ - (pct / 100) * circ;
  const c = size / 2;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={c} cy={c} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
      <circle cx={c} cy={c} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset .6s cubic-bezier(.2,.7,.2,1)" }} />
    </svg>
  );
}

export default function Dashboard({ data }) {
  if (!data) return <div className="center-msg">Loading dashboard…</div>;
  const s = data;
  const tp = s.task_throughput;
  const verdict = s.productivity_index >= 80 ? "Excellent day" : s.productivity_index >= 60 ? "Solid momentum" : "Room to push";

  return (
    <div>
      <SectionHead eyebrow="COMMAND CENTRE" title="Today at a glance"
        sub="Live metrics across habits, tasks and schedule — computed the moment you act." />

      {/* row 1 */}
      <div className="kpi-row">
        <div className="card pi-card rise" style={{ animationDelay: ".04s" }}>
          <div className="pi-ring">
            <Ring pct={s.productivity_index} />
            <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>
              <div><div className="pi-score">{s.productivity_index}</div><div className="pi-label">/ 100</div></div>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink2)" }}>Productivity Index</div>
            <div className="serif" style={{ fontSize: 17, fontWeight: 600, marginTop: 4 }}>{verdict}</div>
            <div style={{ marginTop: 14 }}>
              {[["Habits", "40%"], ["Tasks", "35%"], ["Schedule", "25%"]].map(([l, w]) => (
                <div key={l} className="weight-row"><span>{l}</span><span style={{ color: "var(--pine2)" }}>{w}</span></div>
              ))}
            </div>
          </div>
        </div>

        <div className="card rise" style={{ padding: 22, animationDelay: ".08s" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink2)" }}>Habits today</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 8 }}>
            <span className="serif" style={{ fontSize: 46, fontWeight: 600, lineHeight: 1 }}>{s.habit_completion}</span>
            <span className="mono" style={{ fontSize: 16, color: "var(--ink2)" }}>%</span>
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: "var(--ink2)", marginTop: 2 }}>{s.habits_done} of {s.habits_total} complete</div>
          <div style={{ marginTop: 16, display: "flex", gap: 5 }}>
            {s.habit_bars.map((h) => (
              <div key={h.id} title={h.name} style={{ flex: 1, height: 8, borderRadius: 4, background: h.done ? h.color : "var(--line)", transition: "background .25s" }} />
            ))}
          </div>
        </div>

        <div className="card rise" style={{ padding: 22, animationDelay: ".12s" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink2)" }}>Task throughput</div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, paddingInline: 8 }}>
            {[[tp.today, "today"], [tp.week, "this week"], [tp.month, "this month"]].map(([n, l]) => (
              <div key={l} style={{ flex: 1, textAlign: "center" }}>
                <div className="serif" style={{ fontSize: 30, fontWeight: 600, lineHeight: 1 }}>{n}</div>
                <div className="mono" style={{ fontSize: 9.5, color: "var(--ink2)", marginTop: 3 }}>{l}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 28, paddingTop: 14, borderTop: "1px solid var(--line)", display: "flex", alignItems: "center", gap: 8 }}>
            {s.overdue > 0
              ? <><span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--clay)" }} /><span className="mono" style={{ fontSize: 11.5, color: "var(--clay)" }}>{s.overdue} overdue · needs attention</span></>
              : <><Icon name="check" size={14} color="var(--pine2)" /><span className="mono" style={{ fontSize: 11.5, color: "var(--pine2)" }}>All clear</span></>}
          </div>
        </div>
      </div>

      {/* row 2 */}
      <div className="kpi-row2">
        <div className="card rise" style={{ padding: 22, animationDelay: ".16s" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink2)" }}>Weekly completion rate</div>
            <div className="mono" style={{ fontSize: 10.5, color: "var(--pine2)" }}>7-day rolling</div>
          </div>
          <div className="bars">
            {s.weekly.map((w, i) => {
              const c = w.pct >= 80 ? "#B08F44" : w.pct >= 60 ? "#D2BE86" : "#C09A78";
              return (
                <div key={i} className="bar-col" title={`${w.d} · ${w.pct}% complete`}>
                  <div className="bar-fill" style={{ height: `${w.pct * 1.3}px`, background: c }} />
                  <div className="bar-lbl">{w.d}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card rise" style={{ padding: 22, animationDelay: ".2s" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink2)", marginBottom: 14 }}>Active streaks</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {s.streaks.map((h) => (
              <div key={h.id} style={{ display: "flex", alignItems: "center", gap: 11 }}>
                <span style={{ fontSize: 16, width: 22 }}>{h.icon}</span>
                <span style={{ fontSize: 13.5, flex: 1, fontWeight: 500 }}>{h.name}</span>
                <div style={{ display: "flex", gap: 3 }}>
                  {Array.from({ length: 7 }).map((_, i) => (
                    <span key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: i < Math.min(7, h.streak) ? h.color : "var(--line)" }} />
                  ))}
                </div>
                <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: h.streak > 0 ? "var(--amber)" : "var(--ink2)", display: "flex", alignItems: "center", gap: 3, width: 44, justifyContent: "flex-end" }}>
                  <Icon name="flame" size={12} /> {h.streak}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* goals */}
      <div className="card rise" style={{ padding: 22, marginBottom: 16, animationDelay: ".24s" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink2)" }}>Goal progress</div>
          <span className="mono" style={{ fontSize: 11, color: "var(--pine2)", display: "flex", alignItems: "center", gap: 3 }}>View all <Icon name="arrow_up_right" size={12} /></span>
        </div>
        {s.goals.map((g) => (
          <div key={g.id} style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>{g.title}</span>
              <span className="mono" style={{ fontSize: 11, color: "var(--ink2)" }}>{g.days_left != null ? `${g.days_left}d left · ` : ""}{g.links} linked</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div className="pbar-wrap" style={{ flex: 1 }}><div className="pbar-fill" style={{ width: `${g.pct}%`, background: g.color }} /></div>
              <span className="mono" style={{ fontSize: 13, fontWeight: 700, width: 38, textAlign: "right" }}>{g.pct}%</span>
            </div>
          </div>
        ))}
      </div>

      {/* heatmap */}
      <div className="card rise" style={{ padding: 22, animationDelay: ".28s" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink2)" }}>Consistency · trailing 365 days</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span className="mono" style={{ fontSize: 10, color: "var(--ink2)" }}>less</span>
            {HEAT_TONES.map((t, i) => <span key={i} style={{ width: 10, height: 10, borderRadius: 3, background: t }} />)}
            <span className="mono" style={{ fontSize: 10, color: "var(--ink2)" }}>more</span>
          </div>
        </div>
        <div className="hm-months">{trailingMonthLabels().map((m, i) => <span key={i} className="hm-month">{m}</span>)}</div>
        <div className="heatmap-grid">
          {s.heatmap.map((v, i) => (
            <div key={i} className="hm-cell" title={`${Math.round((v / 4) * 100)}% complete`} style={{ background: HEAT_TONES[v] }} />
          ))}
        </div>
      </div>
    </div>
  );
}
