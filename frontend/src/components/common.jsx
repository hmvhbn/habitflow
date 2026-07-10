import React from "react";
import Icon from "./Icon.jsx";

export function SectionHead({ eyebrow, title, sub }) {
  return (
    <div className="section-head rise">
      <div className="mono section-eyebrow">{eyebrow}</div>
      <h1 className="serif section-title">{title}</h1>
      {sub && <p className="section-sub">{sub}</p>}
    </div>
  );
}

/* Accessible clickable wrapper: real keyboard semantics for div-based controls */
export function Clickable({ as = "div", className = "", onClick, ariaLabel, pressed, children, ...rest }) {
  const Tag = as;
  const onKey = (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick?.(e); }
  };
  return (
    <Tag
      className={className}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-pressed={pressed === undefined ? undefined : String(!!pressed)}
      onClick={onClick}
      onKeyDown={onKey}
      {...rest}
    >
      {children}
    </Tag>
  );
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function MiniCalendar() {
  const now = new Date();
  const year = now.getFullYear();
  const monthIdx = now.getMonth();
  const today = now.getDate();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstDow = new Date(year, monthIdx, 1).getDay();
  const days = ["S", "M", "T", "W", "T", "F", "S"];

  const totalCells = Math.ceil((firstDow + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: totalCells }, (_, i) => {
    const dayNum = i - firstDow + 1;
    return dayNum >= 1 && dayNum <= daysInMonth ? dayNum : null;
  });

  return (
    <div className="mini-cal">
      <div className="mini-cal-head">
        <span className="serif" style={{ fontSize: 14, fontWeight: 600 }}>{MONTH_NAMES[monthIdx]} {year}</span>
        <div style={{ display: "flex", gap: 4 }}>
          <Icon name="chev_left" size={15} color="var(--ink2)" />
          <Icon name="chev_right" size={15} color="var(--ink2)" />
        </div>
      </div>
      <div className="mini-cal-grid">
        {days.map((d, i) => (
          <div key={`h${i}`} className="mono" style={{ fontSize: 9, textAlign: "center", color: "var(--ink2)", paddingBottom: 2 }}>{d}</div>
        ))}
        {cells.map((n, i) => {
          const isToday = n === today;
          return (
            <div key={i} className={`mono mc-day${isToday ? " today" : ""}`}
              style={{ color: n === null ? "transparent" : isToday ? "var(--parchment)" : "var(--ink)" }}>
              {n ?? "·"}
            </div>
          );
        })}
      </div>
    </div>
  );
}
