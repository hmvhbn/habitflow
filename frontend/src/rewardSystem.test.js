import { describe, expect, it } from "vitest";
import {
  achievementSummary,
  contractStatusLabel,
  detectLevelUp,
  formatRewardState,
  missionPercent,
} from "./rewardSystem.js";

describe("rewardSystem helpers", () => {
  it("formats backend vault state without recalculating progression", () => {
    const state = formatRewardState({
      total_xp: 620,
      rank_progress: 12,
      rank: { level: 2, name: "Achiever", min: 501, unlock: "10% fund access" },
      next_rank: { level: 3, name: "Master", min: 1501 },
      missions: [{ id: "daily", status: "complete" }],
      achievements: [{ key: "first_rank_up", unlocked: true }],
      available: 30,
    });

    expect(state.rank.name).toBe("Achiever");
    expect(state.totalXp).toBe(620);
    expect(state.remaining).toBe(881);
    expect(state.completedMissions).toBe(1);
    expect(state.unlockedAchievements).toBe(1);
    expect(state.available).toBe(30);
  });

  it("detects a level-up only when rank increases", () => {
    const levelUp = detectLevelUp(
      { rank: { level: 1, name: "Novice" } },
      { rank: { level: 2, name: "Achiever" }, next_rank: { level: 3, name: "Master" } },
    );

    expect(levelUp.oldRank.name).toBe("Novice");
    expect(levelUp.newRank.name).toBe("Achiever");
    expect(detectLevelUp({ rank: { level: 2 } }, { rank: { level: 2 } })).toBeNull();
  });

  it("maps contract and mission display state", () => {
    expect(contractStatusLabel("available")).toBe("AVAILABLE");
    expect(contractStatusLabel("redeemed")).toBe("REDEEMED");
    expect(contractStatusLabel("locked")).toBe("LOCKED");
    expect(missionPercent({ progress: 1, target: 2 })).toBe(50);
  });

  it("summarizes achievements without crashing on empty state", () => {
    expect(achievementSummary([{ unlocked: true }, { unlocked: false }])).toBe("1/2");
    expect(achievementSummary()).toBe("0/0");
  });

  it("prioritizes the primary action from recovery, habits, rewards, then planning", () => {
    const recovery = formatRewardState({
      comeback: { active: true, title: "Comeback path ready" },
      next_actions: [
        { kind: "reward", label: "Cafe reward", detail: "$20 available" },
        { kind: "habit", label: "Write", detail: "+20 XP base" },
      ],
    });
    const habit = formatRewardState({
      next_actions: [{ kind: "habit", label: "Write", detail: "+20 XP base" }],
    });
    const planning = formatRewardState({});

    expect(recovery.comprehension.primaryAction.label).toBe("Comeback path ready");
    expect(recovery.comprehension.primaryAction.consequence).toContain("protects your XP");
    expect(habit.comprehension.primaryAction.label).toBe("Write");
    expect(habit.comprehension.primaryAction.consequence).toContain("earns +20 XP base");
    expect(planning.comprehension.primaryAction.label).toBe("Plan the first habit");
    expect(planning.comprehension.primaryAction.consequence).toContain("starts the earn -> unlock -> spend loop");
  });

  it("keeps backend planning actions from reading like XP earn events", () => {
    const state = formatRewardState({
      next_actions: [{ kind: "plan", label: "Plan tomorrow's reward loop", detail: "Add or schedule a meaningful habit" }],
    });

    expect(state.comprehension.primaryAction.label).toBe("Plan tomorrow's reward loop");
    expect(state.comprehension.primaryAction.consequence).toBe("Planning creates a clear XP source for the next unlock before any spending decision.");
  });

  it("explains why spendable reward money is or is not available", () => {
    const available = formatRewardState({
      total_fund: 500,
      available: 50,
      rank: { level: 2, name: "Achiever", unlock: "10% fund access" },
    });
    const locked = formatRewardState({
      total_fund: 500,
      available: 0,
      total_xp: 480,
      rank: { level: 1, name: "Novice", unlock: "Base essentials only" },
      next_rank: { level: 2, name: "Achiever", min: 501, unlock: "10% fund access" },
    });

    expect(available.comprehension.spendable.summary).toBe("$50 unlocked");
    expect(available.comprehension.spendable.detail).toContain("Level 2: Achiever");
    expect(locked.comprehension.spendable.summary).toBe("$0 unlocked");
    expect(locked.comprehension.spendable.detail).toContain("21 XP to Level 2");
  });

  it("separates daily reset status from lifetime XP and fund source", () => {
    const state = formatRewardState({
      today: "2026-07-10",
      total_xp: 620,
      total_fund: 1245,
      available: 50,
      fund_source: { kind: "findash", account_id: "1245", account_name: "Reward Fund" },
      rank: { level: 2, name: "Achiever", min: 501, unlock: "10% fund access" },
      next_rank: { level: 3, name: "Master", min: 1501 },
    }, { scheduledCount: 3, completedCount: 1 });

    expect(state.comprehension.resetSummary.detail).toContain("1/3 scheduled habits complete today");
    expect(state.comprehension.xpSummary.detail).toContain("620 lifetime XP stays in the vault");
    expect(state.comprehension.fundSummary.label).toBe("FinDash 1245: Reward Fund");
  });

  it("explains contract availability and lock reasons by rank and spendable clearance", () => {
    const state = formatRewardState({
      available: 15,
      rank: { level: 2, name: "Achiever", unlock: "10% fund access" },
      reward_contracts: [
        { id: "rank-lock", name: "Trip", cost: 10, required_rank_level: 3, status: "locked" },
        { id: "fund-lock", name: "Dinner", cost: 30, required_rank_level: 2, status: "locked" },
        { id: "ready", name: "Book", cost: 12, required_rank_level: 2, status: "available" },
      ],
    });

    expect(state.comprehension.contractsById["rank-lock"].detail).toContain("Reach Level 3");
    expect(state.comprehension.contractsById["fund-lock"].detail).toContain("$15 more spendable clearance");
    expect(state.comprehension.contractsById.ready.detail).toContain("ready to redeem");
  });

  it("summarizes reward receipts with rank and evidence fallbacks", () => {
    const state = formatRewardState({
      receipts: [
        { id: "rr1", reward_name: "Cafe reward", cost: 20, rank_name: "Achiever", evidence: [{ label: "Write" }] },
        { id: "rr2", reward_name: "Book", cost: 12, rank_name: "Novice" },
      ],
    });

    expect(state.comprehension.receiptsById.rr1.detail).toBe("Cafe reward used $20 at Achiever, backed by Write.");
    expect(state.comprehension.receiptsById.rr2.detail).toContain("backed by current clearance");
  });
});
