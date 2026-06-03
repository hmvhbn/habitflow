import React, { useState } from "react";
import Icon from "../components/Icon.jsx";
import { SectionHead, Clickable } from "../components/common.jsx";

const QUADS = {
  q1: { title: "Do First", sub: "URGENT · IMPORTANT", color: "#BE9A7E" },
  q2: { title: "Schedule", sub: "NOT URGENT · IMPORTANT", color: "#C2A868" },
  q3: { title: "Delegate", sub: "URGENT · NOT IMPORTANT", color: "#D8C7A0" },
  q4: { title: "Eliminate", sub: "NOT URGENT · NOT IMPORTANT", color: "#A89E88" },
};
const BADGE = { H: "#BE9A7E", M: "#C2A868", L: "#AEB098" };

function fmtDue(d) {
  if (!d) return null;
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function TaskItem({ t, onToggle, onSubtaskToggle, onTaskDelete }) {
  const done = t.status === "completed";
  const overdue = t.status === "overdue";

  const confirmDelete = (e) => {
    e.stopPropagation();
    if (window.confirm(`Delete task "${t.title}"?`)) onTaskDelete(t.id);
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
        <Clickable className={`task-item${overdue ? " overdue" : ""}`} ariaLabel={`Toggle ${t.title}`}
          pressed={done} onClick={() => onToggle(t.id)} style={{ flex: 1 }}>
          <span className="task-cb" style={{ borderColor: done ? QUADS[t.quadrant].color : "var(--line)", background: done ? QUADS[t.quadrant].color : "transparent" }}>
            {done && <Icon name="check" size={12} color="#2D2A24" sw={3} />}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className={`task-title${done ? " done" : ""}`}>{t.title}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 4, alignItems: "center" }}>
              <span className="task-badge mono" style={{ background: BADGE[t.priority_label] }}>{t.priority_label}</span>
              {t.due_date && <span className={`task-due mono${overdue ? " overdue" : ""}`}>{overdue ? "overdue · " : ""}{fmtDue(t.due_date)}</span>}
              {t.subtasks?.length > 0 && (
                <span className="task-due mono">{t.subtasks.filter((s) => s.done).length}/{t.subtasks.length} sub</span>
              )}
            </div>
          </div>
        </Clickable>
        <button onClick={confirmDelete} aria-label={`Delete ${t.title}`}
          style={{ width: 22, height: 22, border: "none", background: "transparent", color: "var(--ink2)", cursor: "pointer", borderRadius: 4, display: "grid", placeItems: "center", marginTop: 4 }}>
          <Icon name="minus" size={12} />
        </button>
      </div>
      {t.subtasks?.length > 0 && (
        <div style={{ marginLeft: 26, marginTop: 4, display: "flex", flexDirection: "column", gap: 2 }}>
          {t.subtasks.map((s) => (
            <Clickable key={s.id} ariaLabel={`Toggle subtask ${s.label}`} pressed={!!s.done}
              onClick={() => onSubtaskToggle(s.id, !s.done)}
              style={{ display: "flex", gap: 7, alignItems: "center", padding: "3px 0", cursor: "pointer" }}>
              <span style={{ width: 13, height: 13, borderRadius: 4, border: "1.5px solid var(--line)", background: s.done ? "var(--sage)" : "transparent", display: "grid", placeItems: "center", flexShrink: 0 }}>
                {!!s.done && <Icon name="check" size={9} color="#2D2A24" sw={3} />}
              </span>
              <span className="mono" style={{ fontSize: 11, color: s.done ? "var(--ink2)" : "var(--ink)", textDecoration: s.done ? "line-through" : "none" }}>{s.label}</span>
            </Clickable>
          ))}
        </div>
      )}
    </div>
  );
}

function CreateTaskForm({ onTaskCreate }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [quadrant, setQuadrant] = useState("q1");
  const [priority, setPriority] = useState("M");
  const [due, setDue] = useState("");

  const submit = () => {
    const title = draft.trim();
    if (!title) return;
    onTaskCreate({
      title,
      quadrant,
      priority_label: priority,
      due_date: due || null,
    });
    setDraft("");
    setDue("");
    setOpen(false);
  };

  const btnStyle = (active, color) => ({
    padding: "4px 10px", borderRadius: 6, fontSize: 11, fontWeight: active ? 700 : 400,
    background: active ? (color || "var(--pine)") : "var(--bg)",
    border: "1px solid var(--line)",
    color: active ? "var(--parchment)" : "var(--ink2)", cursor: "pointer",
  });

  const inputStyle = {
    padding: "4px 8px", border: "1px solid var(--line)", borderRadius: 6,
    background: "var(--bg)", color: "var(--ink)", fontSize: 12,
  };

  return (
    <div className="card" style={{ padding: 18, marginBottom: 18, maxWidth: 720 }}>
      <div className="add-row" style={{ marginBottom: open ? 14 : 0 }}>
        <input className="add-input" placeholder="Add a task…" value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !open && submit()} aria-label="New task" />
        <button className="tb-icon-btn" style={{ border: "1px solid var(--line)", padding: "0 12px" }}
          onClick={() => setOpen((o) => !o)} aria-label="Toggle options">
          <Icon name={open ? "minus" : "plus"} size={14} />
        </button>
        <button className="tb-focus" onClick={submit} aria-label="Add task"><Icon name="plus" size={15} /> Add</button>
      </div>

      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Quadrant</span>
            {Object.entries(QUADS).map(([k, q]) => (
              <button key={k} className="mono" onClick={() => setQuadrant(k)} style={btnStyle(quadrant === k)}>
                {q.title}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Priority</span>
            {["H", "M", "L"].map((p) => (
              <button key={p} className="mono" onClick={() => setPriority(p)} style={btnStyle(priority === p, BADGE[p])}>
                {p}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Due</span>
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} style={inputStyle} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function Tasks({ tasks, scratch, onToggle, onSubtaskToggle, onTaskCreate, onTaskDelete, onScratchToggle, onScratchCreate }) {
  const [scratchDraft, setScratchDraft] = useState("");

  const submitScratch = () => {
    const text = scratchDraft.trim();
    if (!text) return;
    onScratchCreate(text);
    setScratchDraft("");
  };

  return (
    <div>
      <SectionHead eyebrow="PRIORITISE & EXECUTE" title="Tasks"
        sub="Eisenhower matrix — sort by urgency and importance. Capture loose thoughts in the scratchpad." />

      <CreateTaskForm onTaskCreate={onTaskCreate} />

      <div className="task-grid">
        <div className="matrix-grid">
          {Object.entries(QUADS).map(([key, q]) => {
            const items = tasks.filter((t) => t.quadrant === key && t.status !== "cancelled");
            return (
              <div key={key} className="card quad-card" style={{ borderTop: `3px solid ${q.color}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
                  <div>
                    <div className="quad-title serif">{q.title}</div>
                    <div className="quad-sub mono">{q.sub}</div>
                  </div>
                  <span className="mono" style={{ fontSize: 11, color: "var(--ink2)" }}>{items.length}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {items.length === 0
                    ? <div className="mono" style={{ fontSize: 11, color: "var(--ink2)", padding: "6px 2px" }}>Nothing here.</div>
                    : items.map((t) => <TaskItem key={t.id} t={t} onToggle={onToggle} onSubtaskToggle={onSubtaskToggle} onTaskDelete={onTaskDelete} />)}
                </div>
              </div>
            );
          })}
        </div>

        <div className="card scratch-card">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Icon name="sparkles" size={16} color="var(--pine2)" />
            <span className="serif" style={{ fontSize: 16, fontWeight: 600 }}>Scratchpad</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2, marginBottom: 12 }}>
            {scratch.map((s) => (
              <Clickable key={s.id} className="scratch-item" ariaLabel={`Toggle note ${s.text}`} pressed={!!s.done}
                onClick={() => onScratchToggle(s.id, !s.done)}>
                <span className="scratch-cb" style={{ borderColor: s.done ? "var(--sage)" : "var(--line)", background: s.done ? "var(--sage)" : "transparent" }}>
                  {!!s.done && <Icon name="check" size={10} color="#2D2A24" sw={3} />}
                </span>
                <span className={`scratch-label${s.done ? " done" : ""}`}>{s.text}</span>
              </Clickable>
            ))}
            {scratch.length === 0 && <div className="mono" style={{ fontSize: 11, color: "var(--ink2)" }}>Empty — jot something below.</div>}
          </div>
          <div className="add-row">
            <input className="add-input" placeholder="Quick note…" value={scratchDraft}
              onChange={(e) => setScratchDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitScratch()} aria-label="New note" />
            <button className="tb-icon-btn" style={{ border: "1px solid var(--line)" }} onClick={submitScratch} aria-label="Add note"><Icon name="plus" size={15} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
