import React, { useEffect, useState } from "react";
import Icon from "../components/Icon.jsx";
import { SectionHead, Clickable } from "../components/common.jsx";

const DAY_START = 6 * 60;
const DAY_END = 23 * 60;
const PX_PER_MIN = 1.1;

const CATS = [
  { name: "Deep Work", color: "#C2A868" },
  { name: "Meeting", color: "#D8C7A0" },
  { name: "Break", color: "#CDBA8C" },
  { name: "Exercise", color: "#BE9A7E" },
  { name: "Learning", color: "#B0A07A" },
  { name: "Personal", color: "#AEB098" },
];

function fmt(min) {
  const h = Math.floor(min / 60), m = min % 60;
  const ap = h >= 12 ? "PM" : "AM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${ap}`;
}

function parseTimeStr(s) {
  const [h, m] = s.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function fmtInput(min) {
  const h = Math.floor(min / 60), m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function CreateBlockForm({ onBlockCreate }) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [cat, setCat] = useState(CATS[0]);

  const submit = () => {
    const l = label.trim();
    if (!l) return;
    const sMin = parseTimeStr(start);
    const eMin = parseTimeStr(end);
    if (eMin <= sMin) {
      alert("End time must be after start time.");
      return;
    }
    onBlockCreate({
      label: l,
      start_min: sMin,
      end_min: eMin,
      category: cat.name,
      color: cat.color,
    });
    setLabel("");
    setOpen(false);
  };

  const inputStyle = {
    padding: "4px 8px", border: "1px solid var(--line)", borderRadius: 6,
    background: "var(--bg)", color: "var(--ink)", fontSize: 12,
  };

  return (
    <div className="card" style={{ padding: 18, marginBottom: 16 }}>
      <div className="add-row" style={{ marginBottom: open ? 14 : 0 }}>
        <input className="add-input" placeholder="New block label…" value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !open && submit()} aria-label="New block label" />
        <button className="tb-icon-btn" style={{ border: "1px solid var(--line)", padding: "0 12px" }}
          onClick={() => setOpen((o) => !o)} aria-label="Toggle options">
          <Icon name={open ? "minus" : "plus"} size={14} />
        </button>
        <button className="tb-focus" onClick={submit} aria-label="Add block">Add</button>
      </div>

      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Start</span>
            <input type="time" value={start} onChange={(e) => setStart(e.target.value)} style={inputStyle} />
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)" }}>End</span>
            <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} style={inputStyle} />
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Category</span>
            {CATS.map((c) => (
              <button key={c.name} className="mono"
                onClick={() => setCat(c)}
                style={{
                  padding: "4px 10px", borderRadius: 6, fontSize: 11,
                  fontWeight: cat.name === c.name ? 700 : 400,
                  background: cat.name === c.name ? c.color : "var(--bg)",
                  border: "1px solid var(--line)",
                  color: cat.name === c.name ? "#2D2A24" : "var(--ink2)",
                  cursor: "pointer",
                }}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Schedule({ blocks, onConfirm, onBlockCreate, onBlockDelete }) {
  const [nowMin, setNowMin] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const id = setInterval(() => {
      const d = new Date();
      setNowMin(d.getHours() * 60 + d.getMinutes());
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  const hours = [];
  for (let m = DAY_START; m <= DAY_END; m += 60) hours.push(m);
  const gridHeight = (DAY_END - DAY_START) * PX_PER_MIN;
  const nowTop = (nowMin - DAY_START) * PX_PER_MIN;

  const confirmed = blocks.filter((b) => b.adherence_confirmed).length;
  const adherence = blocks.length ? Math.round((confirmed / blocks.length) * 100) : 0;

  const deleteBlock = (e, id, label) => {
    e.stopPropagation();
    if (window.confirm(`Delete block "${label}"?`)) onBlockDelete(id);
  };

  return (
    <div>
      <SectionHead eyebrow="TIME-BLOCKING" title="Schedule"
        sub={`${blocks.length} blocks today · ${adherence}% adherence confirmed. Tap a block to confirm you followed through.`} />

      <CreateBlockForm onBlockCreate={onBlockCreate} />

      <div className="card" style={{ padding: "24px 22px" }}>
        <div className="sched-wrap" style={{ height: gridHeight }}>
          {hours.map((m) => {
            const top = (m - DAY_START) * PX_PER_MIN;
            return (
              <div key={m}>
                <div className="hour-label mono" style={{ top }}>{fmt(m)}</div>
                <div style={{ position: "absolute", top, left: 52, right: 0, height: 1, background: "var(--line)" }} />
              </div>
            );
          })}

          {nowMin >= DAY_START && nowMin <= DAY_END && (
            <div style={{ position: "absolute", top: nowTop, left: 52, right: 0, height: 2, background: "var(--clay)", zIndex: 5 }}
              title={`Now: ${fmtInput(nowMin)}`}>
              <span style={{ position: "absolute", left: -6, top: -4, width: 10, height: 10, borderRadius: "50%", background: "var(--clay)" }} />
            </div>
          )}

          {blocks.map((b) => {
            const top = (b.start_min - DAY_START) * PX_PER_MIN;
            const height = (b.end_min - b.start_min) * PX_PER_MIN - 4;
            const conf = !!b.adherence_confirmed;
            return (
              <Clickable key={b.id} className="block" ariaLabel={`${b.label}, ${conf ? "confirmed" : "tap to confirm"}`}
                pressed={conf} onClick={() => onConfirm(b.id, !conf)}
                style={{ top, height, background: b.color, opacity: conf ? 1 : 0.62, border: conf ? "none" : "1.5px dashed rgba(45,42,36,.35)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <span className="block-label">{b.label}</span>
                  <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                    {conf && <Icon name="check" size={14} color="#2D2A24" sw={3} />}
                    <button onClick={(e) => deleteBlock(e, b.id, b.label)}
                      aria-label={`Delete ${b.label}`}
                      style={{ border: "none", background: "transparent", cursor: "pointer", padding: 2, display: "grid", placeItems: "center" }}>
                      <Icon name="minus" size={12} color="#2D2A24" />
                    </button>
                  </div>
                </div>
                <span className="block-meta mono">{fmt(b.start_min)} – {fmt(b.end_min)} · {b.category}</span>
              </Clickable>
            );
          })}
        </div>
      </div>
    </div>
  );
}
