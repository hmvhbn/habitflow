import React, { useEffect, useState } from "react";
import Icon from "./Icon.jsx";
import { contractStatusLabel, formatRewardState, missionPercent, money } from "../rewardSystem.js";

export default function RewardContracts({
  vault,
  habits = [],
  onBossSelect,
  onContractCreate,
  onRedeem,
  onComebackComplete,
}) {
  const [rewardName, setRewardName] = useState("");
  const [rewardCost, setRewardCost] = useState("");
  const [requiredRank, setRequiredRank] = useState(1);
  const [bossHabit, setBossHabit] = useState(vault?.boss_habit?.habit_id || "");

  const contracts = vault?.reward_contracts || [];
  const receipts = vault?.receipts || [];
  const missions = vault?.missions || [];
  const achievements = vault?.achievements || [];
  const comeback = vault?.comeback || { active: false };
  const reward = formatRewardState(vault || {});
  const comprehension = reward.comprehension;

  useEffect(() => {
    setBossHabit(vault?.boss_habit?.habit_id || "");
  }, [vault?.boss_habit?.habit_id]);

  const createReward = () => {
    const name = rewardName.trim();
    const cost = Number(rewardCost);
    if (!name || cost <= 0) return;
    onContractCreate?.({ name, cost, required_rank_level: Number(requiredRank) });
    setRewardName("");
    setRewardCost("");
    setRequiredRank(1);
  };

  const saveBoss = () => {
    if (!bossHabit) return;
    onBossSelect?.(bossHabit);
  };

  return (
    <div className="reward-system-stack">
      <section className="reward-section">
        <div className="vault-panel-head compact">
          <div>
            <div className="mono vault-label">MISSION BOARD</div>
            <h3 className="serif">Today&apos;s contracts</h3>
          </div>
          <span className="vault-state open">{missions.filter((mission) => mission.status === "complete").length}/{missions.length}</span>
        </div>
        <div className="mission-list">
          {missions.map((mission) => (
            <div key={mission.id} className={`mission-item ${mission.status}`}>
              <div>
                <strong>{mission.title}</strong>
                <small>{mission.description}</small>
              </div>
              <span className="mono">{missionPercent(mission)}%</span>
            </div>
          ))}
        </div>
      </section>

      <section className="reward-section">
        <div className="vault-panel-head compact">
          <div>
            <div className="mono vault-label">WEEKLY BOSS</div>
            <h3 className="serif">{vault?.boss_habit?.habit_name || "Choose focus"}</h3>
          </div>
          <span className={`vault-state ${vault?.boss_habit?.status === "complete" ? "open" : ""}`}>
            {vault?.boss_habit?.status || "UNSET"}
          </span>
        </div>
        <div className="boss-picker">
          <select value={bossHabit} onChange={(event) => setBossHabit(event.target.value)} aria-label="Select weekly boss habit">
            <option value="">Select boss habit</option>
            {habits.map((habit) => (
              <option key={habit.id} value={habit.id}>{habit.name}</option>
            ))}
          </select>
          <button className="vault-primary icon-only" type="button" onClick={saveBoss} aria-label="Save weekly boss habit">
            <Icon name="check" size={15} />
          </button>
        </div>
      </section>

      <section className={`reward-section comeback ${comeback.active ? "active" : ""}`}>
        <div className="vault-panel-head compact">
          <div>
            <div className="mono vault-label">COMEBACK MODE</div>
            <h3 className="serif">{comeback.title || "Momentum stable"}</h3>
          </div>
        </div>
        <p>{comeback.message || "Your clearance is ready for the next useful action."}</p>
        {(comeback.active || comeback.completed_today) && (
          <button className="vault-primary" type="button" onClick={() => onComebackComplete?.("Recovery action completed")} disabled={comeback.completed_today}>
            {comeback.completed_today ? "Recovery logged" : "Log recovery"}
          </button>
        )}
      </section>

      <section className="reward-section">
        <div className="vault-panel-head compact">
          <div>
            <div className="mono vault-label">REWARD CONTRACTS</div>
            <h3 className="serif">Plan before spend</h3>
          </div>
        </div>
        <div className="contract-form">
          <input value={rewardName} onChange={(event) => setRewardName(event.target.value)} placeholder="Reward name" aria-label="Reward name" />
          <input value={rewardCost} onChange={(event) => setRewardCost(event.target.value)} inputMode="decimal" placeholder="$ cost" aria-label="Reward cost" />
          <select value={requiredRank} onChange={(event) => setRequiredRank(event.target.value)} aria-label="Required clearance">
            <option value={1}>L1</option>
            <option value={2}>L2</option>
            <option value={3}>L3</option>
            <option value={4}>L4</option>
          </select>
          <button className="vault-primary icon-only" type="button" onClick={createReward} aria-label="Create reward contract">
            <Icon name="plus" size={15} />
          </button>
        </div>
        <div className="contract-list">
          {contracts.length === 0 ? (
            <p className="vault-note">{comprehension.noContractsDetail}</p>
          ) : contracts.map((contract) => (
            <div key={contract.id} className={`contract-item ${contract.status}`}>
              <div>
                <strong>{contract.name}</strong>
                <small>Level {contract.required_rank_level} - {money(contract.cost)}</small>
                <small className="reward-reason">{comprehension.contractsById[contract.id]?.detail}</small>
              </div>
              <button className="contract-status" type="button" disabled={contract.status !== "available"} onClick={() => onRedeem?.(contract.id)}>
                {contract.status === "available" ? "Redeem" : contractStatusLabel(contract.status)}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="reward-section">
        <div className="mono vault-label">RECEIPTS</div>
        {receipts.length === 0 ? (
          <p className="vault-note">Redeemed planned rewards will leave an earned-reward receipt here.</p>
        ) : receipts.slice(0, 2).map((receipt) => (
          <div key={receipt.id} className="receipt-item">
            <strong>{receipt.reward_name}</strong>
            <span className="mono">{comprehension.receiptsById[receipt.id]?.summary || `${money(receipt.cost)} at ${receipt.rank_name}`}</span>
            <small>{comprehension.receiptsById[receipt.id]?.detail}</small>
          </div>
        ))}
      </section>

      <section className="reward-section">
        <div className="mono vault-label">MASTERY</div>
        <div className="achievement-list">
          {achievements.map((achievement) => (
            <span key={achievement.key} className={`achievement-pill ${achievement.unlocked ? "unlocked" : ""}`}>
              {achievement.title}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
