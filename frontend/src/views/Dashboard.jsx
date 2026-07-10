import React, { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import Icon from "../components/Icon.jsx";
import RewardContracts from "../components/RewardContracts.jsx";
import { formatRewardState, money } from "../rewardSystem.js";

const DIFFICULTIES = {
  easy: { label: "Easy", xp: 10, color: "#5eead4", icon: "✨" },
  medium: { label: "Medium", xp: 20, color: "#facc15", icon: "🎯" },
  hard: { label: "Hard", xp: 30, color: "#fb7185", icon: "🏋" },
};

const PRIVILEGES = [
  { level: 1, title: "Base essentials", detail: "Bills, groceries, transport" },
  { level: 2, title: "Order takeout", detail: "One planned treat inside clearance" },
  { level: 2, title: "Low-cost entertainment", detail: "Movies, books, small upgrades" },
  { level: 3, title: "Major planned purchase", detail: "A larger item inside your unlocked cap" },
  { level: 3, title: "Uber instead of transit", detail: "Convenience privileges open" },
  { level: 4, title: "Luxury privileges", detail: "Full rewards fund clearance" },
];

function xpForHabit(habit) {
  if (habit.difficulty && DIFFICULTIES[habit.difficulty]) return DIFFICULTIES[habit.difficulty].xp;
  if (habit.type === "quant" && Number(habit.target_value) >= 30) return DIFFICULTIES.hard.xp;
  if (habit.type === "quant") return DIFFICULTIES.medium.xp;
  return DIFFICULTIES.easy.xp;
}

function streakMultiplier(streak) {
  if (streak >= 21) return 1.6;
  if (streak >= 14) return 1.4;
  if (streak >= 5) return 1.2;
  return 1;
}

function calcHabitXp(habit) {
  const base = xpForHabit(habit);
  const multiplier = streakMultiplier(habit.streak || 0);
  return Math.round(base * multiplier);
}

function MiniTrend({ weekly = [] }) {
  const days = weekly.length ? weekly : [
    { d: "Mon", pct: 20 }, { d: "Tue", pct: 40 }, { d: "Wed", pct: 65 },
    { d: "Thu", pct: 55 }, { d: "Fri", pct: 80 }, { d: "Sat", pct: 62 }, { d: "Sun", pct: 74 },
  ];
  return (
    <div className="vault-trend" aria-label="Weekly XP and spending trend">
      {days.map((day, idx) => {
        const xpHeight = Math.max(16, Math.min(96, day.pct || 0));
        const spendHeight = Math.max(10, 28 + ((idx % 4) * 9));
        return (
          <div className="vault-trend-day" key={`${day.d}-${idx}`}>
            <div className="vault-trend-bars">
              <span className="vault-bar xp" style={{ height: `${xpHeight}%` }} title={`${day.d} XP`} />
              <span className="vault-bar spend" style={{ height: `${spendHeight}%` }} title={`${day.d} spend`} />
            </div>
            <span>{day.d}</span>
          </div>
        );
      })}
    </div>
  );
}

function SpendModal({ available, onClose, onSpend }) {
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("Reward spend");
  const parsed = Number(amount);
  const canSpend = parsed > 0 && parsed <= available;

  return (
    <div className="vault-modal-backdrop" role="presentation">
      <div className="vault-modal card" role="dialog" aria-modal="true" aria-labelledby="spend-title">
        <div className="vault-modal-head">
          <div>
            <div className="section-eyebrow">CLEARANCE REQUEST</div>
            <h2 id="spend-title" className="serif">Log spend</h2>
          </div>
          <button className="tb-icon-btn" type="button" onClick={onClose} aria-label="Close spend dialog">
            <Icon name="minus" size={16} />
          </button>
        </div>
        <label className="vault-field">
          <span>Amount</span>
          <input value={amount} inputMode="decimal" onChange={(e) => setAmount(e.target.value)} placeholder="$0" />
        </label>
        <label className="vault-field">
          <span>Label</span>
          <input value={label} onChange={(e) => setLabel(e.target.value)} />
        </label>
        <div className="vault-modal-foot">
          <span className="mono">Available: {money(available)}</span>
          <button className="vault-primary" type="button" disabled={!canSpend} onClick={() => onSpend(parsed, label)}>
            Log spend
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard({ data, habits = [], onCheckin, onHabitCreate }) {
  const [vault, setVault] = useState(null);
  const [fundInput, setFundInput] = useState("");
  const [spendOpen, setSpendOpen] = useState(false);
  const [newHabit, setNewHabit] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [burst, setBurst] = useState(false);
  const [activity, setActivity] = useState([
    "Daily actions reset by date; XP stays in the vault.",
    "Rank decay watch: complete one habit every 3 days to avoid XP drift.",
  ]);

  const loadVault = useCallback(async () => {
    try {
      setVault(await api.vault());
    } catch {
      setVault(null);
    }
  }, []);

  useEffect(() => {
    loadVault();
  }, [loadVault]);

  const habitSummary = useMemo(() => {
    const scheduled = habits.filter((habit) => habit.scheduled_today !== false);
    const completed = scheduled.filter((habit) => habit.done);
    const completionRate = scheduled.length ? Math.round((completed.length / scheduled.length) * 100) : 0;

    return {
      scheduled,
      completed,
      completionRate,
      allClear: scheduled.length > 0 && completionRate === 100,
    };
  }, [habits]);

  const reward = useMemo(() => formatRewardState(vault || {}, {
    allClear: habitSummary.allClear,
    completedCount: habitSummary.completed.length,
    scheduledCount: habitSummary.scheduled.length,
  }), [vault, habitSummary.allClear, habitSummary.completed.length, habitSummary.scheduled.length]);
  const { rank, upcoming, totalXp, rankProgress } = reward;
  const comprehension = reward.comprehension;
  const primaryAction = comprehension.primaryAction;
  const lockedFund = reward.totalFund;
  const available = reward.available;
  const isFindashFund = reward.fundSource?.kind === "findash";

  const addActivity = (line) => {
    setActivity((current) => [line, ...current].slice(0, 6));
  };

  const triggerBurst = () => {
    setBurst(true);
    window.setTimeout(() => setBurst(false), 700);
  };

  const completeHabit = async (habit) => {
    if (habit.done) return;
    await onCheckin?.(habit.id, { status: "completed" });
    await loadVault();
    const xp = calcHabitXp(habit);
    addActivity(`Earned ${xp} XP from "${habit.name}" toward the next unlock and spendable rewards.`);
    triggerBurst();
  };

  const createHabit = async () => {
    const name = newHabit.trim();
    if (!name) return;
    const preset = DIFFICULTIES[difficulty];
    await onHabitCreate?.({
      name,
      icon: preset.icon,
      color: preset.color,
      difficulty,
      type: "binary",
      target_value: 1,
      unit: "",
      frequency_type: "daily",
      frequency_days: "",
      target_count: 1,
    });
    addActivity(`Planned "${name}" as a ${preset.label} XP source for the earn -> unlock -> spend loop.`);
    setNewHabit("");
    await loadVault();
  };

  const injectFund = async () => {
    const value = Number(fundInput);
    if (!value || value <= 0) return;
    const nextVault = await api.vaultFund({ amount: value, label: "Fund injection" });
    setVault(nextVault);
    addActivity(`Added ${money(value)} to the locked rewards fund; habits unlock access before spend.`);
    setFundInput("");
  };

  const logSpend = async (amount, label) => {
    const nextVault = await api.vaultSpend({ amount, label: label || "Reward spend" });
    setVault(nextVault);
    addActivity(`Spent ${money(amount)} inside current clearance: ${label || "Reward spend"}.`);
    setSpendOpen(false);
  };

  const setBossHabit = async (habitId) => {
    const nextVault = await api.vaultBoss(habitId);
    setVault(nextVault);
    const selected = habits.find((habit) => habit.id === habitId);
    addActivity(`Set weekly boss habit "${selected?.name || "selected habit"}" as a bonus unlock source.`);
  };

  const createRewardContract = async (body) => {
    const nextVault = await api.rewardContractCreate(body);
    setVault(nextVault);
    addActivity(`Planned reward "${body.name}" for ${money(body.cost)} before spending.`);
  };

  const redeemRewardContract = async (id) => {
    const nextVault = await api.rewardContractRedeem(id);
    setVault(nextVault);
    const receipt = nextVault.receipts?.[0];
    addActivity(`Redeemed earned reward "${receipt?.reward_name || "reward"}" and created a receipt.`);
  };

  const completeComeback = async (note) => {
    const nextVault = await api.vaultComebackComplete(note);
    setVault(nextVault);
    addActivity("Logged recovery action to protect the XP path and resume the loop.");
  };

  if (!data && habits.length === 0) {
    return <div className="center-msg">Loading HabitVault...</div>;
  }

  return (
    <div className="vault-screen">
      <header className="vault-header rise">
        <div>
          <div className="section-eyebrow">HABIT VAULT</div>
          <h1 className="serif section-title">HabitVault</h1>
          <p className="section-sub">Complete habits for XP, unlock rank clearance, then spend only what the vault marks as available.</p>
        </div>
        <div className="vault-header-stats">
          <div>
            <span className="mono">Today</span>
            <strong>{habitSummary.completionRate}%</strong>
          </div>
          <div>
            <span className="mono">Spendable</span>
            <strong>{money(available)}</strong>
          </div>
        </div>
      </header>

      <section className="vault-loop-strip rise" aria-label="Reward loop summary">
        <div className="loop-steps" aria-label="Daily reset and XP persistence">
          {comprehension.loopSteps.map((step) => (
            <div className="loop-step" key={step.label}>
              <span className="mono">{step.label}</span>
              <strong>{step.detail}</strong>
            </div>
          ))}
        </div>
        <div className="loop-state">
          <div className="loop-status-card">
            <span className="mono">TODAY RESETS</span>
            <strong>{comprehension.resetSummary.done}/{comprehension.resetSummary.scheduled} done</strong>
            <small>{comprehension.resetSummary.detail}</small>
          </div>
          <div className="loop-status-card">
            <span className="mono">XP DOES NOT RESET</span>
            <strong>{totalXp.toLocaleString()} XP</strong>
            <small>{comprehension.xpSummary.detail}</small>
          </div>
          <div className="loop-status-card">
            <span className="mono">REWARD FUND</span>
            <strong>{money(lockedFund)}</strong>
            <small>{comprehension.fundSummary.label}. {comprehension.fundSummary.detail}</small>
          </div>
          <div className="primary-action-card">
            <span className="mono">{primaryAction.kind}</span>
            <strong>{primaryAction.label}</strong>
            <small>{primaryAction.consequence}</small>
          </div>
        </div>
      </section>

      <section className="vault-grid">
        <aside className="vault-panel card status-vault rise" style={{ animationDelay: ".04s" }}>
          <div className="rank-hero">
            <div className="rank-avatar">HV</div>
            <div>
              <div className="mono vault-label">CURRENT CLEARANCE</div>
              <h2 className="serif">Level {rank.level}: {rank.name}</h2>
              <p>{rank.unlock}</p>
            </div>
          </div>

          <div className="xp-block">
            <div className="xp-row">
              <span className="mono">{totalXp.toLocaleString()} XP</span>
              <span className="mono">{upcoming ? `${upcoming.min.toLocaleString()} XP next` : "Max rank"}</span>
            </div>
            <div className="vault-xp-track">
              <div className="vault-xp-fill" style={{ width: `${rankProgress}%` }} />
              {burst && <span className="vault-burst"><Icon name="sparkles" size={16} /> XP</span>}
            </div>
          </div>

          <div className="fund-matrix">
            <div>
              <span className="mono">{isFindashFund ? "FinDash balance" : "Total locked fund"}</span>
              <strong>{money(lockedFund)}</strong>
            </div>
            <div>
              <span className="mono">Available to spend</span>
              <strong>{money(available)}</strong>
            </div>
            <div>
              <span className="mono">Spent this week</span>
              <strong>{money(vault?.spent_this_week ?? 0)}</strong>
            </div>
          </div>

          {isFindashFund ? (
            <p className="fund-source-note">
              Synced from FinDash account {reward.fundSource.account_id} ({reward.fundSource.account_name || "Reward Fund"}).
            </p>
          ) : (
            <div className="fund-inject">
              <input
                value={fundInput}
                inputMode="decimal"
                onChange={(e) => setFundInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && injectFund()}
                placeholder="Add fund amount"
                aria-label="Add money to total locked fund"
              />
              <button type="button" onClick={injectFund} aria-label="Inject funds">
                <Icon name="plus" size={15} />
              </button>
            </div>
          )}

          <button className="vault-primary claim" type="button" onClick={() => setSpendOpen(true)} disabled={available <= 0}>
            Claim / log spend
          </button>
          <p className="vault-note">{comprehension.spendable.detail}</p>
        </aside>

        <main className="vault-panel card action-zone rise" style={{ animationDelay: ".08s" }}>
          <div className="vault-panel-head">
            <div>
              <div className="mono vault-label">DAILY ACTION ZONE</div>
              <h2 className="serif">Do next, see why</h2>
            </div>
            <span className={`vault-state ${habitSummary.allClear ? "open" : ""}`}>{habitSummary.allClear ? "CLEAR" : "ACTIVE"}</span>
          </div>

          <div className="next-action-note" aria-label="Primary next action">
            <span className="mono">{primaryAction.kind}</span>
            <strong>{primaryAction.label}</strong>
            <small>{primaryAction.detail} - {primaryAction.consequence}</small>
          </div>

          <div className="quick-habit">
            <input
              value={newHabit}
              onChange={(e) => setNewHabit(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createHabit()}
              placeholder="Add a new habit..."
              aria-label="Add a new habit"
            />
            <div className="difficulty-tabs" role="group" aria-label="Difficulty">
              {Object.entries(DIFFICULTIES).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  className={difficulty === key ? "active" : ""}
                  onClick={() => setDifficulty(key)}
                  style={{ "--difficulty": item.color }}
                >
                  {item.label[0]}
                </button>
              ))}
            </div>
            <button className="vault-primary icon-only" type="button" onClick={createHabit} aria-label="Add habit">
              <Icon name="plus" size={16} />
            </button>
          </div>

          <div className="habit-checklist">
            {habitSummary.scheduled.length === 0 ? (
              <div className="center-msg">{comprehension.emptyHabitDetail}</div>
            ) : habitSummary.scheduled.map((habit) => {
              const xp = calcHabitXp(habit);
              return (
                <button
                  type="button"
                  key={habit.id}
                  className={`vault-habit-row${habit.done ? " done" : ""}`}
                  onClick={() => completeHabit(habit)}
                  disabled={habit.done}
                  aria-pressed={habit.done}
                >
                  <span className="vault-check">{habit.done && <Icon name="check" size={16} />}</span>
                  <span className="vault-habit-main">
                    <strong>{habit.name}</strong>
                    <small className="mono">{xp} XP today - {habit.streak || 0} day streak</small>
                  </span>
                  <span className="vault-multiplier">{streakMultiplier(habit.streak || 0).toFixed(1)}x</span>
                </button>
              );
            })}
          </div>
        </main>

        <aside className="vault-panel card rewards-ledger rise" style={{ animationDelay: ".12s" }}>
          <div className="vault-panel-head">
            <div>
              <div className="mono vault-label">REWARD OS</div>
              <h2 className="serif">Earn, plan, redeem</h2>
              <p className="vault-note inline">{comprehension.spendable.summary}: {comprehension.spendable.detail}</p>
            </div>
          </div>

          <RewardContracts
            vault={vault}
            habits={habits}
            onBossSelect={setBossHabit}
            onContractCreate={createRewardContract}
            onRedeem={redeemRewardContract}
            onComebackComplete={completeComeback}
          />

          <div className="privilege-list">
            {PRIVILEGES.map((perk) => {
              const unlocked = rank.level >= perk.level;
              return (
                <div key={perk.title} className={`privilege-item${unlocked ? " unlocked" : ""}`}>
                  <span className="privilege-lock">{unlocked ? "OPEN" : "LOCK"}</span>
                  <div>
                    <strong>{perk.title}</strong>
                    <small>Level {perk.level} - {perk.detail}</small>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="trend-card">
            <div className="trend-head">
              <span className="mono">Weekly XP vs spend</span>
              <span className="mono">XP / $</span>
            </div>
            <MiniTrend weekly={data?.weekly} />
          </div>

          <div className="activity-log">
            <div className="mono vault-label">MICRO-LOG</div>
            {[
              ...activity,
              ...(vault?.transactions ?? []).map((tx) => `${tx.kind === "deposit" ? "Deposited" : "Spent"} ${money(tx.amount)}: ${tx.label || "Vault transaction"}.`),
            ].slice(0, 6).map((line, index) => (
              <p key={`${line}-${index}`}>{line}</p>
            ))}
          </div>
        </aside>
      </section>

      {spendOpen && <SpendModal available={available} onClose={() => setSpendOpen(false)} onSpend={logSpend} />}
    </div>
  );
}
