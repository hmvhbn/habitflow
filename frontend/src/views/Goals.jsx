import React, { useState } from "react";
import Icon from "../components/Icon.jsx";
import { SectionHead, Clickable } from "../components/common.jsx";

const GOAL_COLORS = ["#C2A868", "#BE9A7E", "#B0A07A", "#CDBA8C", "#A89E88", "#D8C7A0"];
const GOAL_CATEGORIES = ["Career", "Health", "Learning", "Finance", "Personal", "Relationships"];

function Ring({ pct, color, size = 96, stroke = 9 }) {
  const r = (size - stroke) / 2 - 2;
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

function GoalCard({ g, onMilestoneToggle, onGoalDelete }) {
  const onTrack = (g.days_left == null || g.days_left > 14) ? "On track" : g.days_left >= 0 ? "Tightening" : "Overdue";

  const confirmDelete = () => {
    if (window.confirm(`Delete goal "${g.title}"? Key results and milestones will be removed.`)) {
      onGoalDelete(g.id);
    }
  };

  return (
    <div className="card goal-card" style={{ position: "relative" }}>
      <button onClick={confirmDelete} aria-label={`Delete ${g.title}`}
        style={{ position: "absolute", top: 8, right: 8, width: 22, height: 22, border: "none", background: "transparent", color: "var(--ink2)", cursor: "pointer", borderRadius: 4, display: "grid", placeItems: "center" }}>
        <Icon name="minus" size={14} />
      </button>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <span className="mono" style={{ fontSize: 9.5, letterSpacing: 1, padding: "2px 8px", borderRadius: 5, background: "var(--bg)", border: "1px solid var(--line)", color: "var(--pine2)", fontWeight: 700 }}>
            {g.framework}
          </span>
          <div className="mono" style={{ fontSize: 9.5, color: "var(--ink2)", marginTop: 8, letterSpacing: 1 }}>{(g.category || "").toUpperCase()}</div>
        </div>
      </div>

      <div className="goal-ring-wrap">
        <Ring pct={g.pct} color={g.color} />
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
          <div style={{ textAlign: "center" }}>
            <div className="serif" style={{ fontSize: 24, fontWeight: 600, lineHeight: 1 }}>{g.pct}</div>
            <div className="mono" style={{ fontSize: 8, color: "var(--ink2)" }}>%</div>
          </div>
        </div>
      </div>

      <div className="serif" style={{ fontSize: 17, fontWeight: 600, textAlign: "center", lineHeight: 1.2 }}>{g.title}</div>

      {g.framework === "OKR" && g.key_results?.length > 0 && (
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
          {g.key_results.map((kr) => {
            const span = (kr.target_value - kr.start_value) || 1;
            const p = Math.max(0, Math.min(100, ((kr.current_value - kr.start_value) / span) * 100));
            return (
              <div key={kr.id}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                  <span style={{ fontSize: 11.5 }}>{kr.name}</span>
                  <span className="mono" style={{ fontSize: 10.5, color: "var(--ink2)" }}>{kr.current_value}/{kr.target_value}</span>
                </div>
                <div className="pbar-wrap" style={{ height: 6 }}><div className="pbar-fill" style={{ width: `${p}%`, background: g.color }} /></div>
              </div>
            );
          })}
        </div>
      )}

      {g.framework === "SMART" && g.milestones?.length > 0 && (
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 4 }}>
          {g.milestones.map((m) => (
            <Clickable key={m.id} ariaLabel={`Toggle milestone ${m.name}`} pressed={!!m.done}
              onClick={() => onMilestoneToggle(m.id)}
              style={{ display: "flex", gap: 8, alignItems: "center", padding: "3px 0", cursor: "pointer" }}>
              <span style={{ width: 15, height: 15, borderRadius: 5, flexShrink: 0, border: "1.5px solid var(--line)", background: m.done ? g.color : "transparent", display: "grid", placeItems: "center" }}>
                {!!m.done && <Icon name="check" size={10} color="#2D2A24" sw={3} />}
              </span>
              <span style={{ fontSize: 11.5, color: m.done ? "var(--ink2)" : "var(--ink)", textDecoration: m.done ? "line-through" : "none" }}>{m.name}</span>
            </Clickable>
          ))}
        </div>
      )}

      <div className="goal-stats">
        <div className="goal-kv"><div className="goal-kv-n mono">{g.days_left != null ? g.days_left : "∞"}</div><div className="goal-kv-l mono">DAYS LEFT</div></div>
        <div className="goal-kv"><div className="goal-kv-n mono">{g.links}</div><div className="goal-kv-l mono">LINKED</div></div>
        <div className="goal-kv"><div className="goal-kv-n mono" style={{ color: onTrack === "Overdue" ? "var(--clay)" : "var(--pine2)", fontSize: 12 }}>{onTrack}</div><div className="goal-kv-l mono">STATUS</div></div>
      </div>
    </div>
  );
}

function CreateGoalForm({ onGoalCreate }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [framework, setFramework] = useState("SMART");
  const [category, setCategory] = useState("Personal");
  const [targetDate, setTargetDate] = useState("");
  const [color, setColor] = useState("#C2A868");
  const [keyResults, setKeyResults] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [krDraft, setKrDraft] = useState({ name: "", target_value: 100 });
  const [msDraft, setMsDraft] = useState({ name: "", due_date: "" });

  const submit = () => {
    const t = title.trim();
    if (!t) return;
    onGoalCreate({
      title: t,
      framework,
      category,
      target_date: targetDate || null,
      color,
      key_results: framework === "OKR" ? keyResults : [],
      milestones: framework === "SMART" ? milestones : [],
    });
    setTitle("");
    setKeyResults([]);
    setMilestones([]);
    setOpen(false);
  };

  const addKr = () => {
    const n = krDraft.name.trim();
    if (!n) return;
    setKeyResults((k) => [...k, { name: n, start_value: 0, target_value: Number(krDraft.target_value) || 100, current_value: 0 }]);
    setKrDraft({ name: "", target_value: 100 });
  };

  const addMs = () => {
    const n = msDraft.name.trim();
    if (!n) return;
    setMilestones((m) => [...m, { name: n, due_date: msDraft.due_date || null, done: false }]);
    setMsDraft({ name: "", due_date: "" });
  };

  const btnStyle = (active) => ({
    padding: "4px 12px", borderRadius: 6, fontSize: 11, fontWeight: active ? 700 : 400,
    background: active ? "var(--pine)" : "var(--bg)", border: "1px solid var(--line)",
    color: active ? "var(--parchment)" : "var(--ink2)", cursor: "pointer",
  });

  const inputStyle = {
    padding: "4px 8px", border: "1px solid var(--line)", borderRadius: 6,
    background: "var(--bg)", color: "var(--ink)", fontSize: 12,
  };

  return (
    <div className="card" style={{ padding: 18, marginBottom: 16 }}>
      <div className="add-row" style={{ marginBottom: open ? 14 : 0 }}>
        <input
          className="add-input"
          placeholder="New goal title…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !open && submit()}
          aria-label="New goal title"
        />
        <button
          className="tb-icon-btn"
          style={{ border: "1px solid var(--line)", padding: "0 12px" }}
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle options"
        >
          <Icon name={open ? "minus" : "plus"} size={14} />
        </button>
        <button className="tb-focus" onClick={submit} aria-label="Add goal">Add</button>
      </div>

      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 90 }}>Framework</span>
            {["OKR", "SMART"].map((f) => (
              <button key={f} className="mono" onClick={() => setFramework(f)} style={btnStyle(framework === f)}>
                {f}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 90 }}>Category</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              style={{ ...inputStyle, cursor: "pointer" }}>
              {GOAL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 90 }}>Target date</span>
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)}
              style={inputStyle} />
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 90 }}>Color</span>
            {GOAL_COLORS.map((c) => (
              <button key={c} onClick={() => setColor(c)}
                style={{ width: 24, height: 24, borderRadius: "50%", background: c, border: `2.5px solid ${color === c ? "var(--ink)" : "transparent"}`, cursor: "pointer" }} />
            ))}
          </div>

          {framework === "OKR" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 6, borderTop: "1px solid var(--line)" }}>
              <span className="mono" style={{ fontSize: 11, color: "var(--ink2)" }}>Key results</span>
              {keyResults.map((kr, i) => (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 12, flex: 1 }}>{kr.name}</span>
                  <span className="mono" style={{ fontSize: 11, color: "var(--ink2)" }}>target {kr.target_value}</span>
                  <button onClick={() => setKeyResults((kk) => kk.filter((_, j) => j !== i))}
                    style={{ border: "none", background: "transparent", color: "var(--ink2)", cursor: "pointer" }}>
                    <Icon name="minus" size={12} />
                  </button>
                </div>
              ))}
              <div style={{ display: "flex", gap: 6 }}>
                <input value={krDraft.name} placeholder="KR name"
                  onChange={(e) => setKrDraft({ ...krDraft, name: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addKr())}
                  style={{ ...inputStyle, flex: 1 }} />
                <input type="number" value={krDraft.target_value}
                  onChange={(e) => setKrDraft({ ...krDraft, target_value: e.target.value })}
                  style={{ ...inputStyle, width: 70 }} />
                <button className="mono" onClick={addKr} style={btnStyle(false)}>+ KR</button>
              </div>
            </div>
          )}

          {framework === "SMART" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 6, borderTop: "1px solid var(--line)" }}>
              <span className="mono" style={{ fontSize: 11, color: "var(--ink2)" }}>Milestones</span>
              {milestones.map((m, i) => (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 12, flex: 1 }}>{m.name}</span>
                  <span className="mono" style={{ fontSize: 11, color: "var(--ink2)" }}>{m.due_date || "no date"}</span>
                  <button onClick={() => setMilestones((mm) => mm.filter((_, j) => j !== i))}
                    style={{ border: "none", background: "transparent", color: "var(--ink2)", cursor: "pointer" }}>
                    <Icon name="minus" size={12} />
                  </button>
                </div>
              ))}
              <div style={{ display: "flex", gap: 6 }}>
                <input value={msDraft.name} placeholder="Milestone"
                  onChange={(e) => setMsDraft({ ...msDraft, name: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addMs())}
                  style={{ ...inputStyle, flex: 1 }} />
                <input type="date" value={msDraft.due_date}
                  onChange={(e) => setMsDraft({ ...msDraft, due_date: e.target.value })}
                  style={inputStyle} />
                <button className="mono" onClick={addMs} style={btnStyle(false)}>+ MS</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Goals({ goals, onMilestoneToggle, onGoalCreate, onGoalDelete }) {
  return (
    <div>
      <SectionHead eyebrow="DIRECTION" title="Goals"
        sub="OKRs track measurable key results; SMART goals roll up linked habits, tasks and milestones." />
      <CreateGoalForm onGoalCreate={onGoalCreate} />
      {goals.length === 0
        ? <div className="center-msg">No active goals — add one above.</div>
        : <div className="goals-grid">{goals.map((g) => <GoalCard key={g.id} g={g} onMilestoneToggle={onMilestoneToggle} onGoalDelete={onGoalDelete} />)}</div>}
    </div>
  );
}
