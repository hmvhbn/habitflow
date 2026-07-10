import React, { useEffect, useMemo, useRef, useState } from "react";
import Icon from "./Icon.jsx";

/* ⌘K command palette. Turns the previously-decorative topbar search into a real,
   keyboard-driven launcher: jump to any view, or act on a habit/task from anywhere. */

const NAV = [
  { key: "dashboard", label: "Dashboard" },
  { key: "goals", label: "Goals" },
  { key: "habits", label: "Habits" },
  { key: "tasks", label: "Tasks" },
  { key: "schedule", label: "Schedule" },
  { key: "calendar", label: "Calendar" },
];
const GROUP_ORDER = ["Navigation", "Actions", "Habits", "Tasks", "Goals"];

function buildItems({ setView, setFocus, focus, habits, tasks, goals, onCheckin, onTaskToggle, onQuickAdd, close }) {
  const items = [];

  NAV.forEach((n) => items.push({
    id: `nav-${n.key}`, group: "Navigation", icon: n.key,
    label: `Go to ${n.label}`, keywords: n.key,
    run: () => { setView(n.key); close(); },
  }));

  items.push({
    id: "act-focus", group: "Actions", icon: "eye",
    label: focus ? "Exit focus mode" : "Enter focus mode", keywords: "focus distraction essentials",
    run: () => { setFocus((f) => !f); close(); },
  });
  items.push({
    id: "act-quickadd", group: "Actions", icon: "plus",
    label: "Quick add calendar event", keywords: "new event schedule",
    run: () => { onQuickAdd?.(); close(); },
  });
  items.push({
    id: "act-export", group: "Actions", icon: "download",
    label: "Export all data (JSON)", keywords: "backup download",
    run: () => { window.location.href = "/api/export/all.json"; close(); },
  });

  (habits || []).filter((h) => h.scheduled_today !== false).forEach((h) => {
    if (!h.done && h.type !== "quant") {
      items.push({
        id: `habit-${h.id}`, group: "Habits", icon: "check",
        label: `Complete: ${h.name}`, hint: `${h.streak || 0}d streak`, keywords: h.name,
        run: () => { onCheckin?.(h.id, { status: "completed" }); close(); },
      });
    } else {
      items.push({
        id: `habit-${h.id}`, group: "Habits", icon: "habits",
        label: `Open: ${h.name}`, hint: h.done ? "done today" : "quantitative", keywords: h.name,
        run: () => { setView("habits"); close(); },
      });
    }
  });

  (tasks || []).filter((t) => t.status !== "completed" && t.status !== "cancelled").forEach((t) => {
    items.push({
      id: `task-${t.id}`, group: "Tasks", icon: "check",
      label: `Complete: ${t.title}`,
      hint: [t.priority_label, t.status === "overdue" ? "overdue" : null].filter(Boolean).join(" · "),
      keywords: t.title,
      run: () => { onTaskToggle?.(t.id); close(); },
    });
  });

  (goals || []).forEach((g) => items.push({
    id: `goal-${g.id}`, group: "Goals", icon: "goals",
    label: `Open goal: ${g.title}`, keywords: g.title,
    run: () => { setView("goals"); close(); },
  }));

  return items;
}

export default function CommandPalette({
  open, onClose, setView, setFocus, focus,
  habits, tasks, goals, onCheckin, onTaskToggle, onQuickAdd,
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const allItems = useMemo(
    () => buildItems({ setView, setFocus, focus, habits, tasks, goals, onCheckin, onTaskToggle, onQuickAdd, close: onClose }),
    [setView, setFocus, focus, habits, tasks, goals, onCheckin, onTaskToggle, onQuickAdd, onClose],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    const tokens = q.split(/\s+/);
    return allItems.filter((it) => {
      const hay = `${it.label} ${it.hint || ""} ${it.keywords || ""}`.toLowerCase();
      return tokens.every((tk) => hay.includes(tk));
    });
  }, [allItems, query]);

  const indexOf = useMemo(() => {
    const map = new Map();
    filtered.forEach((it, i) => map.set(it, i));
    return map;
  }, [filtered]);

  const groups = useMemo(() => {
    const map = new Map();
    filtered.forEach((it) => {
      if (!map.has(it.group)) map.set(it.group, []);
      map.get(it.group).push(it);
    });
    return GROUP_ORDER.filter((g) => map.has(g)).map((g) => ({ group: g, items: map.get(g) }));
  }, [filtered]);

  useEffect(() => {
    if (!open) return undefined;
    setQuery("");
    setActive(0);
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(raf);
  }, [open]);

  useEffect(() => { setActive(0); }, [query]);

  useEffect(() => {
    const node = listRef.current?.querySelector(`[data-idx="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(filtered.length - 1, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); filtered[active]?.run(); }
    else if (e.key === "Escape") { e.preventDefault(); onClose(); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(filtered.length - 1); }
    else if (e.key === "Tab") { e.preventDefault(); }
  };

  const activeItem = filtered[active];

  return (
    <div className="cmdk-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="cmdk card rise" role="dialog" aria-modal="true" aria-label="Command palette"
        onMouseDown={(e) => e.stopPropagation()} onKeyDown={onKeyDown}>
        <div className="cmdk-input-row">
          <Icon name="search" size={17} color="var(--ink2)" />
          <input
            ref={inputRef}
            className="cmdk-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search views, habits, tasks, actions…"
            aria-label="Command palette search"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-activedescendant={activeItem ? `cmdk-opt-${activeItem.id}` : undefined}
          />
          <span className="cmdk-esc mono">ESC</span>
        </div>

        <div className="cmdk-list" id="cmdk-list" role="listbox" ref={listRef}>
          {filtered.length === 0 ? (
            <div className="cmdk-empty mono">No matches for “{query}”.</div>
          ) : groups.map((grp) => (
            <div className="cmdk-group" key={grp.group}>
              <div className="cmdk-group-label mono">{grp.group}</div>
              {grp.items.map((it) => {
                const idx = indexOf.get(it);
                const isActive = idx === active;
                return (
                  <div
                    key={it.id}
                    id={`cmdk-opt-${it.id}`}
                    data-idx={idx}
                    role="option"
                    aria-selected={isActive}
                    className={`cmdk-item${isActive ? " active" : ""}`}
                    onMouseMove={() => setActive(idx)}
                    onClick={() => it.run()}
                  >
                    <span className="cmdk-item-icon"><Icon name={it.icon} size={16} /></span>
                    <span className="cmdk-item-label">{it.label}</span>
                    {it.hint && <span className="cmdk-item-hint mono">{it.hint}</span>}
                    {isActive && <span className="cmdk-item-enter"><Icon name="enter" size={13} /></span>}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="cmdk-foot mono">
          <span><b>↑↓</b> navigate</span>
          <span><b>↵</b> select</span>
          <span><b>esc</b> close</span>
        </div>
      </div>
    </div>
  );
}
