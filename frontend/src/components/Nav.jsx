import React from "react";
import Icon from "./Icon.jsx";
import { Clickable, MiniCalendar } from "./common.jsx";

const NAV = [
  { key: "dashboard", label: "Dashboard" },
  { key: "goals", label: "Goals" },
  { key: "habits", label: "Habits" },
  { key: "tasks", label: "Tasks" },
  { key: "schedule", label: "Schedule" },
  { key: "calendar", label: "Calendar" },
];

export function Sidebar({ view, setView, overdue = 0 }) {
  return (
    <aside id="sidebar">
      <div className="logo-wrap">
        <div className="logo-icon"><Icon name="flame" size={18} color="#FBF8F1" sw={2.2} /></div>
        <div>
          <div className="logo-name">HabitFlow</div>
          <div className="logo-ver">PRO · v1.0</div>
        </div>
      </div>
      <nav>
        {NAV.map((n) => {
          const active = view === n.key;
          return (
            <Clickable key={n.key} className={`nav-btn${active ? " active" : ""}`}
              ariaLabel={n.label} onClick={() => setView(n.key)}
              aria-current={active ? "page" : undefined}>
              <Icon name={n.key} size={18} sw={active ? 2.3 : 2} />
              <span className="nav-label">{n.label}</span>
              {n.key === "tasks" && overdue > 0 && <span className="nav-badge">{overdue}</span>}
            </Clickable>
          );
        })}
      </nav>
      <MiniCalendar />
      <Clickable className="quick-add" ariaLabel="Quick add">
        <Icon name="plus" size={16} /> Quick add
      </Clickable>
    </aside>
  );
}

const DOW_FULL = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function TopBar({ focus, setFocus }) {
  const now = new Date();
  const dow = DOW_FULL[now.getDay()];
  const dateLabel = `${MONTH_NAMES[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  return (
    <header id="topbar">
      <div className="tb-date">
        <div className="mono" style={{ fontSize: 10, color: "var(--ink2)", letterSpacing: 1 }}>{dow}</div>
        <div className="serif" style={{ fontSize: 16, fontWeight: 600, lineHeight: 1 }}>{dateLabel}</div>
      </div>
      <div className="tb-search">
        <Icon name="search" size={15} />
        <span style={{ flex: 1 }}>Search everything…</span>
        <span className="tb-kbd mono"><Icon name="cmd" size={10} /> K</span>
      </div>
      <div style={{ flex: 1 }} />
      <Clickable className={`tb-focus${focus ? " on" : ""}`} ariaLabel="Toggle focus mode"
        pressed={focus} onClick={() => setFocus((f) => !f)}>
        <Icon name="eye" size={15} /> Focus
      </Clickable>
      <Clickable className="tb-icon-btn" ariaLabel="Notifications"><Icon name="bell" size={17} /></Clickable>
      <a className="tb-icon-btn" href="/api/export/all.json" aria-label="Export data" title="Export all data (JSON)">
        <Icon name="download" size={17} />
      </a>
      <div className="avatar">EX</div>
    </header>
  );
}
