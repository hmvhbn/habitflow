import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import Icon from "./Icon.jsx";
import { Clickable, MiniCalendar } from "./common.jsx";
import LevelUpCeremony from "./LevelUpCeremony.jsx";
import { achievementSummary, formatRewardState, money } from "../rewardSystem.js";

function ExpSystemModal({ habits = [], initialVault, onClose }) {
  const [vault, setVault] = useState(initialVault || null);

  useEffect(() => {
    let cancelled = false;
    api.vault()
      .then((nextVault) => { if (!cancelled) setVault(nextVault); })
      .catch(() => { if (!cancelled) setVault(null); });

    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    setVault(initialVault || null);
  }, [initialVault]);

  const exp = useMemo(() => {
    const scheduled = habits.filter((habit) => habit.scheduled_today !== false);
    const completed = scheduled.filter((habit) => habit.done);
    const state = formatRewardState(vault, {
      allClear: scheduled.length > 0 && completed.length === scheduled.length,
    });
    return {
      ...state,
      scheduled,
      completed,
    };
  }, [habits, vault]);

  return (
    <div className="exp-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="exp-modal card" role="dialog" aria-modal="true" aria-labelledby="exp-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="exp-modal-head">
          <div>
            <div className="mono vault-label">EXP SYSTEM</div>
            <h2 id="exp-title" className="serif">Level {exp.rank.level}: {exp.rank.name}</h2>
            <p>{exp.rank.unlock}</p>
          </div>
          <button className="tb-icon-btn" type="button" onClick={onClose} aria-label="Close EXP system">
            <Icon name="minus" size={16} />
          </button>
        </div>

        <div className="exp-xp-row">
          <span className="mono">{exp.totalXp.toLocaleString()} XP</span>
          <span className="mono">{exp.upcoming ? `${exp.remaining.toLocaleString()} XP to Level ${exp.upcoming.level}` : "Max clearance"}</span>
        </div>
        <div className="vault-xp-track exp-track" aria-label={`EXP progress ${exp.rankProgress}%`}>
          <div className="vault-xp-fill" style={{ width: `${exp.rankProgress}%` }} />
        </div>

        <div className="exp-stat-grid">
          <div>
            <span className="mono">Today earned</span>
            <strong>{exp.explanation?.bonus_xp || 0} bonus XP</strong>
          </div>
          <div>
            <span className="mono">Completed</span>
            <strong>{exp.completed.length}/{exp.scheduled.length}</strong>
          </div>
          <div>
            <span className="mono">Spendable</span>
            <strong>{money(exp.available)}</strong>
          </div>
        </div>

        <div className="exp-loop-card" aria-label="EXP reward loop summary">
          <div className="loop-steps compact">
            {exp.comprehension.loopSteps.map((step) => (
              <div className="loop-step" key={step.label}>
                <span className="mono">{step.label}</span>
                <strong>{step.detail}</strong>
              </div>
            ))}
          </div>
          <p>{exp.comprehension.currentState}</p>
          <div className="next-action-note compact">
            <span className="mono">{exp.comprehension.primaryAction.kind}</span>
            <strong>{exp.comprehension.primaryAction.label}</strong>
            <small>{exp.comprehension.primaryAction.consequence}</small>
          </div>
        </div>

        <div className="exp-section">
          <div className="exp-section-head">
            <span className="mono vault-label">NEXT UNLOCK</span>
            {exp.decayDays > 0 && <span className="exp-warning mono">Decay active: {exp.decayDays}d</span>}
          </div>
          <div className="exp-rank-item unlocked">
            <span className="exp-rank-level mono">L{exp.rank.level}</span>
            <div>
              <strong>{exp.rank.name}</strong>
              <small>{exp.rank.unlock}</small>
            </div>
          </div>
          {exp.upcoming && (
            <div className="exp-rank-item">
              <span className="exp-rank-level mono">L{exp.upcoming.level}</span>
              <div>
                <strong>{exp.upcoming.name}</strong>
                <small>{exp.remaining.toLocaleString()} XP remaining - {exp.upcoming.unlock}</small>
              </div>
            </div>
          )}
        </div>

        <div className="exp-section">
          <div className="mono vault-label">MISSION STATE</div>
          <div className="exp-action-list">
            {exp.missions.slice(0, 3).map((mission) => (
              <div key={mission.id} className="exp-action-item">
                <span>{mission.title}</span>
                <strong className="mono">{mission.status}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="exp-section">
          <div className="mono vault-label">NEXT REWARD ACTIONS</div>
          {exp.nextActions.length === 0 ? (
            <p className="exp-empty">{exp.comprehension.allClearDetail}</p>
          ) : (
            <div className="exp-action-list">
              {exp.nextActions.map((action) => (
                <div key={`${action.kind}-${action.label}`} className="exp-action-item">
                  <span>{action.label}</span>
                  <strong className="mono">{action.detail}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="exp-rules">
          <span className="mono">Achievements {achievementSummary(exp.achievements)}</span>
          <span className="mono">Missions {exp.completedMissions}/{exp.missions.length}</span>
          <span className="mono">Boss {exp.bossHabit?.status || "unset"}</span>
          <span className="mono">{exp.comeback?.active ? "Comeback active" : "Momentum stable"}</span>
        </div>
      </section>
    </div>
  );
}

const NAV = [
  { key: "dashboard", label: "Dashboard" },
  { key: "goals", label: "Goals" },
  { key: "habits", label: "Habits" },
  { key: "tasks", label: "Tasks" },
  { key: "schedule", label: "Schedule" },
  { key: "calendar", label: "Calendar" },
];

export function Sidebar({ view, setView, overdue = 0, onQuickAdd }) {
  return (
    <aside id="sidebar">
      <div className="logo-wrap">
        <div className="logo-icon"><Icon name="flame" size={18} color="#FBF8F1" sw={2.2} /></div>
        <div>
          <div className="logo-name">HabitVault</div>
          <div className="logo-ver">REWARD OS</div>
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
      <Clickable className="quick-add" ariaLabel="Quick add calendar event" onClick={onQuickAdd}>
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

export function TopBar({ focus, setFocus, habits, onSearch }) {
  const [expOpen, setExpOpen] = useState(false);
  const [vault, setVault] = useState(null);
  const [levelUp, setLevelUp] = useState(null);
  const now = new Date();
  const dow = DOW_FULL[now.getDay()];
  const dateLabel = `${MONTH_NAMES[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;

  useEffect(() => {
    let cancelled = false;
    api.vault()
      .then((nextVault) => {
        if (cancelled) return;
        setVault((previous) => {
          const previousLevel = previous?.rank?.level;
          const nextLevel = nextVault?.rank?.level;
          if (previousLevel && nextLevel && nextLevel > previousLevel) {
            setLevelUp({ oldRank: previous.rank, newRank: nextVault.rank, nextRank: nextVault.next_rank });
          }
          return nextVault;
        });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [habits]);

  return (
    <>
      <header id="topbar">
        <div className="tb-date">
          <div className="mono" style={{ fontSize: 10, color: "var(--ink2)", letterSpacing: 1 }}>{dow}</div>
          <div className="serif" style={{ fontSize: 16, fontWeight: 600, lineHeight: 1 }}>{dateLabel}</div>
        </div>
        <button className="tb-search" type="button" onClick={onSearch} aria-label="Open command palette">
          <Icon name="search" size={15} />
          <span style={{ flex: 1 }}>Search vault...</span>
          <span className="tb-kbd mono"><Icon name="cmd" size={10} /> K</span>
        </button>
        <div style={{ flex: 1 }} />
        <Clickable className={`tb-focus${focus ? " on" : ""}`} ariaLabel="Toggle focus mode"
          pressed={focus} onClick={() => setFocus((f) => !f)}>
          <Icon name="eye" size={15} /> Focus
        </Clickable>
        <Clickable className="tb-icon-btn" ariaLabel="Notifications"><Icon name="bell" size={17} /></Clickable>
        <a className="tb-icon-btn" href="/api/export/all.json" aria-label="Export data" title="Export all data (JSON)">
          <Icon name="download" size={17} />
        </a>
        <button className="avatar exp-trigger" type="button" onClick={() => setExpOpen(true)} aria-label="Open EXP system" title="Open EXP system">
          EX
        </button>
      </header>
      {expOpen && <ExpSystemModal habits={habits} initialVault={vault} onClose={() => setExpOpen(false)} />}
      <LevelUpCeremony levelUp={levelUp} onClose={() => setLevelUp(null)} />
    </>
  );
}
