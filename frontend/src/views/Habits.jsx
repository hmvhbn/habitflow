import React, { useState } from "react";
import Icon from "../components/Icon.jsx";
import { SectionHead } from "../components/common.jsx";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const PRESET_ICONS = ["✨", "🧠", "📖", "💧", "🏋", "🧘", "🌙", "🎯", "💪", "🎨", "🍎", "🏃"];
const COLORS = ["#C2A868", "#D8C7A0", "#BE9A7E", "#B0A07A", "#CDBA8C", "#A89E88"];

function freqLabel(h) {
  if (h.frequency_type === "daily") return "Daily";
  if (h.frequency_type === "days_of_week") {
    const days = (h.frequency_days || "").split(",").filter((x) => x !== "").map(Number);
    return days.map((d) => DAY_NAMES[d]).join(" · ") || "Custom";
  }
  if (h.frequency_type === "times_per_week") return `${h.target_count}× / week`;
  if (h.frequency_type === "monthly") return `${h.target_count}× / month`;
  return "";
}

function step(h) {
  return h.target_value >= 8 ? Math.max(1, Math.round(h.target_value / 4)) : 0.5;
}

function HabitCard({ h, onCheckin, onHabitDelete }) {
  const isQuant = h.type === "quant";
  const pct = isQuant ? Math.min(100, (h.value / h.target_value) * 100) : 0;
  const s = step(h);

  const confirmDelete = () => {
    if (window.confirm(`Delete habit "${h.name}"? Logs and streaks will be removed.`)) {
      onHabitDelete(h.id);
    }
  };

  return (
    <div className="card habit-card" style={{ position: "relative" }}>
      <button
        onClick={confirmDelete}
        aria-label={`Delete ${h.name}`}
        style={{
          position: "absolute", top: 8, right: 8, width: 22, height: 22,
          border: "none", background: "transparent", color: "var(--ink2)",
          cursor: "pointer", borderRadius: 4, display: "grid", placeItems: "center",
        }}
      >
        <Icon name="minus" size={14} />
      </button>
      <span className="habit-emoji" aria-hidden="true">{h.icon}</span>
      <div className="habit-body">
        <div className="habit-name">{h.name}</div>
        <div className="habit-freq mono">
          {freqLabel(h)} · target {isQuant ? `${h.target_value}${h.unit ? " " + h.unit : ""}` : "complete"}
        </div>

        {isQuant && (
          <div style={{ marginTop: 8 }}>
            <div className="pbar-wrap"><div className="pbar-fill" style={{ width: `${pct}%`, background: h.color }} /></div>
            <div className="mono" style={{ fontSize: 11, marginTop: 4, color: "var(--ink2)" }}>
              {h.value} / {h.target_value} {h.unit}
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 14, marginTop: 8, alignItems: "center" }}>
          <span className="habit-streak mono"><Icon name="flame" size={12} /> {h.streak} day{h.streak === 1 ? "" : "s"}</span>
          <span className="habit-best mono">best {h.best}</span>
        </div>
      </div>

      {isQuant ? (
        <div className="quant-btns">
          <button className="q-btn" style={{ background: h.color }} aria-label={`Add ${s} ${h.unit} to ${h.name}`}
            onClick={() => onCheckin(h.id, { value: s })}>
            <Icon name="plus" size={15} color="#2D2A24" sw={2.4} />
          </button>
          <button className="q-btn" style={{ background: "var(--line)" }} aria-label={`Remove ${s} ${h.unit} from ${h.name}`}
            onClick={() => onCheckin(h.id, { value: -s })}>
            <Icon name="minus" size={15} color="var(--ink)" sw={2.4} />
          </button>
        </div>
      ) : (
        <button className="bin-check" aria-pressed={h.done}
          aria-label={`Mark ${h.name} ${h.done ? "incomplete" : "complete"}`}
          style={{ borderColor: h.done ? h.color : "var(--line)", background: h.done ? h.color : "transparent" }}
          onClick={() => onCheckin(h.id, { status: "completed" })}>
          {h.done && <Icon name="check" size={20} color="#2D2A24" sw={2.6} />}
        </button>
      )}
    </div>
  );
}

function CreateHabitForm({ onHabitCreate }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("binary");
  const [icon, setIcon] = useState("✨");
  const [color, setColor] = useState("#C2A868");
  const [freqType, setFreqType] = useState("daily");
  const [dows, setDows] = useState([]);
  const [targetValue, setTargetValue] = useState(1);
  const [unit, setUnit] = useState("");
  const [targetCount, setTargetCount] = useState(3);

  const submit = () => {
    const n = name.trim();
    if (!n) return;
    onHabitCreate({
      name: n,
      icon,
      color,
      type,
      target_value: type === "quant" ? Number(targetValue) || 1 : 1,
      unit: type === "quant" ? unit : "",
      frequency_type: freqType,
      frequency_days: freqType === "days_of_week" ? dows.sort().join(",") : "",
      target_count: Number(targetCount) || 1,
    });
    setName("");
    setDows([]);
    setOpen(false);
  };

  const toggleDow = (n) => {
    setDows((cur) => cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]);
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
          placeholder="New habit name…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !open && submit()}
          aria-label="New habit name"
        />
        <button
          className="tb-icon-btn"
          style={{ border: "1px solid var(--line)", padding: "0 12px" }}
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle options"
        >
          <Icon name={open ? "minus" : "plus"} size={14} />
        </button>
        <button className="tb-focus" onClick={submit} aria-label="Add habit">Add</button>
      </div>

      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Type</span>
            {["binary", "quant"].map((t) => (
              <button key={t} className="mono" onClick={() => setType(t)} style={btnStyle(type === t)}>
                {t}
              </button>
            ))}
          </div>

          {type === "quant" && (
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Target</span>
              <input
                type="number" value={targetValue} min={0.1} step={0.5}
                onChange={(e) => setTargetValue(e.target.value)}
                style={{ ...inputStyle, width: 70 }}
              />
              <input
                value={unit} onChange={(e) => setUnit(e.target.value)}
                placeholder="unit (e.g. L, pages)"
                style={{ ...inputStyle, width: 130 }}
              />
            </div>
          )}

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Frequency</span>
            {["daily", "days_of_week", "times_per_week", "monthly"].map((f) => (
              <button key={f} className="mono" onClick={() => setFreqType(f)} style={btnStyle(freqType === f)}>
                {f === "daily" ? "Daily" : f === "days_of_week" ? "Days" : f === "times_per_week" ? "×/week" : "Monthly"}
              </button>
            ))}
            {(freqType === "times_per_week" || freqType === "monthly") && (
              <input
                type="number" value={targetCount} min={1} max={31}
                onChange={(e) => setTargetCount(e.target.value)}
                style={{ ...inputStyle, width: 50 }}
              />
            )}
          </div>

          {freqType === "days_of_week" && (
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Days</span>
              {DAY_NAMES.map((d, i) => (
                <button key={d} className="mono" onClick={() => toggleDow(i)} style={btnStyle(dows.includes(i))}>
                  {d}
                </button>
              ))}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Icon</span>
            {PRESET_ICONS.map((ic) => (
              <button key={ic} onClick={() => setIcon(ic)}
                style={{ fontSize: 18, width: 32, height: 32, border: `1.5px solid ${icon === ic ? "var(--pine)" : "var(--line)"}`, borderRadius: 6, background: "var(--bg)", cursor: "pointer" }}>
                {ic}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 11, color: "var(--ink2)", width: 80 }}>Color</span>
            {COLORS.map((c) => (
              <button key={c} onClick={() => setColor(c)}
                style={{ width: 24, height: 24, borderRadius: "50%", background: c, border: `2.5px solid ${color === c ? "var(--ink)" : "transparent"}`, cursor: "pointer" }} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Habits({ habits, onCheckin, onHabitCreate, onHabitDelete }) {
  const done = habits.filter((h) => h.done).length;
  return (
    <div>
      <SectionHead eyebrow="DAILY PRACTICE" title="Habits"
        sub={`${done} of ${habits.length} complete today. Tap to check off binary habits or step quantitative ones up and down.`} />
      <CreateHabitForm onHabitCreate={onHabitCreate} />
      {habits.length === 0
        ? <div className="center-msg">No habits yet — add one above.</div>
        : <div className="habit-grid">{habits.map((h) => <HabitCard key={h.id} h={h} onCheckin={onCheckin} onHabitDelete={onHabitDelete} />)}</div>}
    </div>
  );
}
