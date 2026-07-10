import React, { useEffect, useRef, useState } from "react";
import Icon from "../components/Icon.jsx";
import { SectionHead } from "../components/common.jsx";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EVENT_COLORS = ["#C2A868", "#BE9A7E", "#B0A07A", "#CDBA8C", "#A89E88", "#D8C7A0"];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function daysInMonth(year, monthIdx) {
  return new Date(year, monthIdx + 1, 0).getDate();
}

function CreateEventForm({ onEventCreate, defaultDate, quickAddSignal }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [allDay, setAllDay] = useState(false);
  const [color, setColor] = useState("#C2A868");
  const titleRef = useRef(null);

  useEffect(() => {
    if (!quickAddSignal) return;
    setOpen(true);
    window.requestAnimationFrame(() => titleRef.current?.focus());
  }, [quickAddSignal]);

  const submit = () => {
    const t = title.trim();
    if (!t || !date) return;
    const startDt = allDay ? `${date}T00:00:00` : `${date}T${start}:00`;
    const endDt = allDay ? `${date}T23:59:59` : `${date}T${end}:00`;
    onEventCreate({
      title: t,
      notes: "",
      start_datetime: startDt,
      end_datetime: endDt,
      all_day: allDay,
      color_tag: color,
      recurrence_rule: "",
    });
    setTitle("");
    setOpen(false);
  };

  const inputStyle = {
    padding: "4px 8px", border: "1px solid var(--line)", borderRadius: 6,
    background: "var(--bg)", color: "var(--ink)", fontSize: 12,
  };

  return (
    <div className="card" style={{ padding: 18, marginBottom: 16 }}>
      <div className="add-row" style={{ marginBottom: open ? 14 : 0 }}>
        <input ref={titleRef} className="add-input" placeholder="New event title…" value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !open && submit()} aria-label="New event title" />
        <button className="tb-icon-btn" style={{ border: "1px solid var(--line)", padding: "0 12px" }}
          onClick={() => setOpen((o) => !o)} aria-label="Toggle options">
          <Icon name={open ? "minus" : "plus"} size={14} />
        </button>
        <button className="tb-focus" onClick={submit} aria-label="Add event">Add</button>
      </div>

      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
            <label style={{ display: "flex", gap: 4, alignItems: "center", fontSize: 12, marginLeft: 8 }}>
              <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
              All-day
            </label>
          </div>
          {!allDay && (
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Time</span>
              <input type="time" value={start} onChange={(e) => setStart(e.target.value)} style={inputStyle} />
              <span className="mono" style={{ fontSize: 11, color: "var(--ink2)" }}>to</span>
              <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} style={inputStyle} />
            </div>
          )}
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Color</span>
            {EVENT_COLORS.map((c) => (
              <button key={c} onClick={() => setColor(c)}
                style={{ width: 24, height: 24, borderRadius: "50%", background: c, border: `2.5px solid ${color === c ? "var(--ink)" : "transparent"}`, cursor: "pointer" }} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Calendar({ events, onEventCreate, onEventDelete, quickAddSignal = 0 }) {
  const [vtab, setVtab] = useState("Month");
  const todayDt = new Date();
  const [year, setYear] = useState(todayDt.getFullYear());
  const [monthIdx, setMonthIdx] = useState(todayDt.getMonth());

  const dim = daysInMonth(year, monthIdx);
  const firstOffset = new Date(year, monthIdx, 1).getDay();

  const byDay = {};
  for (const e of events) {
    const d = new Date(e.start_datetime);
    if (d.getFullYear() === year && d.getMonth() === monthIdx) {
      const day = d.getDate();
      (byDay[day] = byDay[day] || []).push(e);
    }
  }

  const cells = [];
  for (let i = 0; i < firstOffset; i++) cells.push(null);
  for (let d = 1; d <= dim; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const isCurrentMonth = year === todayDt.getFullYear() && monthIdx === todayDt.getMonth();
  const todayOfMonth = isCurrentMonth ? todayDt.getDate() : null;

  const startOfToday = new Date(todayDt.getFullYear(), todayDt.getMonth(), todayDt.getDate());
  const upcoming = [...events]
    .filter((e) => new Date(e.start_datetime) >= startOfToday)
    .sort((a, b) => new Date(a.start_datetime) - new Date(b.start_datetime))
    .slice(0, 6);

  const prevMonth = () => {
    if (monthIdx === 0) { setMonthIdx(11); setYear(year - 1); }
    else setMonthIdx(monthIdx - 1);
  };
  const nextMonth = () => {
    if (monthIdx === 11) { setMonthIdx(0); setYear(year + 1); }
    else setMonthIdx(monthIdx + 1);
  };

  const defaultDate = `${todayDt.getFullYear()}-${String(todayDt.getMonth() + 1).padStart(2, "0")}-${String(todayDt.getDate()).padStart(2, "0")}`;

  const deleteEvent = (id, title) => {
    if (window.confirm(`Delete event "${title}"?`)) onEventDelete(id);
  };

  return (
    <div>
      <SectionHead eyebrow="PLAN AHEAD" title="Calendar"
        sub="Your month at a glance. Events surface as coloured markers; today is outlined." />

      <CreateEventForm onEventCreate={onEventCreate} defaultDate={defaultDate} quickAddSignal={quickAddSignal} />

      <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
        {["Day", "Week", "Month"].map((t) => (
          <button key={t} className={`view-tab${vtab === t ? " active" : ""}`} onClick={() => setVtab(t)}
            aria-pressed={vtab === t}>{t}</button>
        ))}
        <div style={{ flex: 1 }} />
        <div className="layer-tab"><span className="layer-dot" style={{ background: "var(--pine)" }} /> Events</div>
      </div>

      <div className="card" style={{ padding: 22 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div className="serif" style={{ fontSize: 22, fontWeight: 600 }}>{MONTH_NAMES[monthIdx]} {year}</div>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={prevMonth} aria-label="Previous month"
              style={{ width: 28, height: 28, border: "1px solid var(--line)", borderRadius: 6, background: "var(--bg)", cursor: "pointer" }}>‹</button>
            <button onClick={() => { setYear(todayDt.getFullYear()); setMonthIdx(todayDt.getMonth()); }}
              className="mono" style={{ padding: "0 12px", fontSize: 11, border: "1px solid var(--line)", borderRadius: 6, background: "var(--bg)", cursor: "pointer" }}>
              Today
            </button>
            <button onClick={nextMonth} aria-label="Next month"
              style={{ width: 28, height: 28, border: "1px solid var(--line)", borderRadius: 6, background: "var(--bg)", cursor: "pointer" }}>›</button>
          </div>
        </div>
        <div className="cal-day-grid" style={{ marginBottom: 6 }}>
          {DOW.map((d) => <div key={d} className="cal-head-cell mono">{d.toUpperCase()}</div>)}
        </div>
        <div className="cal-day-grid">
          {cells.map((d, i) => {
            if (d === null) return <div key={i} className="cal-cell empty" />;
            const evs = byDay[d] || [];
            const isToday = d === todayOfMonth;
            return (
              <div key={i} className={`cal-cell${isToday ? " today" : ""}`}>
                <div className={`cal-num mono${isToday ? " today" : ""}`}>{d}</div>
                <div className="cal-dots">
                  {evs.slice(0, 4).map((e) => (
                    <span key={e.id} className="cal-dot" title={e.title} style={{ background: e.color_tag }} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ padding: 22, marginTop: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink2)", marginBottom: 14 }}>Upcoming</div>
        {upcoming.length === 0
          ? <div className="mono" style={{ fontSize: 11.5, color: "var(--ink2)" }}>Nothing scheduled ahead.</div>
          : upcoming.map((e) => {
            const dt = new Date(e.start_datetime);
            return (
              <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderBottom: "1px solid var(--line)" }}>
                <span style={{ width: 9, height: 9, borderRadius: "50%", background: e.color_tag, flexShrink: 0 }} />
                <span style={{ fontSize: 13.5, fontWeight: 500, flex: 1 }}>{e.title}</span>
                <span className="mono" style={{ fontSize: 11, color: "var(--ink2)" }}>
                  {dt.toLocaleDateString("en-US", { month: "short", day: "numeric" })} · {dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                </span>
                <button onClick={() => deleteEvent(e.id, e.title)} aria-label={`Delete ${e.title}`}
                  style={{ width: 22, height: 22, border: "none", background: "transparent", color: "var(--ink2)", cursor: "pointer", borderRadius: 4, display: "grid", placeItems: "center" }}>
                  <Icon name="minus" size={12} />
                </button>
              </div>
            );
          })}
      </div>
    </div>
  );
}
