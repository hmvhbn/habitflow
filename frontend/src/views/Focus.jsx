import React from "react";
import Icon from "../components/Icon.jsx";
import { SectionHead, Clickable } from "../components/common.jsx";

export default function Focus({ habits, tasks, onCheckin, onToggle }) {
  // binary habits not yet done + high-priority active tasks
  const habitsToDo = habits.filter((h) => h.type === "binary" && !h.done);
  const priority = tasks.filter((t) => t.priority_label === "H" && t.status !== "completed" && t.status !== "cancelled");

  return (
    <div className="focus-wrap">
      <SectionHead eyebrow="FOCUS MODE" title="The essentials"
        sub="Distraction stripped away — just the binary habits left for today and your high-priority tasks." />

      <div className="card" style={{ padding: 26 }}>
        <div className="mono" style={{ fontSize: 11, letterSpacing: 1.5, color: "var(--amber)", marginBottom: 12 }}>HABITS LEFT</div>
        {habitsToDo.length === 0
          ? <div style={{ display: "flex", gap: 8, alignItems: "center", color: "var(--pine2)", paddingBottom: 8 }}>
              <Icon name="check" size={16} /> <span style={{ fontSize: 14 }}>All binary habits done.</span>
            </div>
          : habitsToDo.map((h) => (
            <Clickable key={h.id} className="focus-item" ariaLabel={`Complete ${h.name}`} pressed={false}
              onClick={() => onCheckin(h.id, { status: "completed" })}>
              <span style={{ width: 26, height: 26, borderRadius: 8, border: "2px solid var(--line)", flexShrink: 0 }} />
              <span style={{ fontSize: 15.5 }}>{h.icon} {h.name}</span>
            </Clickable>
          ))}

        <div className="mono" style={{ fontSize: 11, letterSpacing: 1.5, color: "var(--amber)", margin: "22px 0 12px" }}>PRIORITY TASKS</div>
        {priority.length === 0
          ? <div className="mono" style={{ fontSize: 12, color: "var(--ink2)" }}>No high-priority tasks outstanding.</div>
          : priority.map((t) => (
            <Clickable key={t.id} className="focus-item" ariaLabel={`Complete ${t.title}`} pressed={false}
              onClick={() => onToggle(t.id)}>
              <span style={{ width: 22, height: 22, borderRadius: 6, border: "2px solid var(--line)", flexShrink: 0 }} />
              <span style={{ fontSize: 15, flex: 1 }}>{t.title}</span>
              {t.status === "overdue" && <span className="mono" style={{ fontSize: 10, color: "var(--clay)" }}>overdue</span>}
            </Clickable>
          ))}
      </div>
    </div>
  );
}
