export const FALLBACK_RANK = {
  level: 1,
  name: "Novice",
  min: 0,
  max: 500,
  unlock: "Base essentials only",
};

export function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function indexById(items, builder) {
  return items.reduce((byId, item) => {
    if (item?.id) byId[item.id] = builder(item);
    return byId;
  }, {});
}

function formatNextUnlock(state) {
  if (!state.upcoming) return "You are at maximum clearance.";
  if (state.remaining <= 0) return `Level ${state.upcoming.level} is ready when the vault refreshes.`;
  return `${state.remaining.toLocaleString()} XP to Level ${state.upcoming.level}: ${state.upcoming.name}.`;
}

function buildPrimaryAction(state) {
  const comeback = state.comeback || {};
  if (comeback.active && !comeback.completed_today) {
    return {
      kind: "comeback",
      label: comeback.title || "Log a recovery action",
      detail: comeback.message || "Recovery actions restart momentum without penalty language.",
      consequence: "Logging recovery protects your XP path and moves the vault back toward earned clearance.",
    };
  }

  const prioritized = [...state.nextActions].sort((left, right) => {
    const order = { comeback: 0, habit: 1, boss: 2, reward: 3, plan: 4 };
    return (order[left.kind] ?? 5) - (order[right.kind] ?? 5);
  });
  const action = prioritized[0];
  if (action) {
    const kind = action.kind || "action";
    const earns = action.detail ? `earns ${action.detail}` : "earns XP";
    let consequence = `${action.label} ${earns} toward the next unlock.`;
    if (kind === "reward") {
      consequence = "Redeeming records an earned-reward receipt without changing the habit chain.";
    }
    if (kind === "plan") {
      consequence = "Planning creates a clear XP source for the next unlock before any spending decision.";
    }
    return {
      kind,
      label: action.label,
      detail: action.detail || "Next useful vault action",
      consequence,
    };
  }

  if (state.habitContext?.allClear) {
    return {
      kind: "plan",
      label: "Plan tomorrow's XP",
      detail: "All scheduled habits are clear today.",
      consequence: "Planning tomorrow keeps the earn -> unlock -> spend loop ready without adding pressure today.",
    };
  }

  return {
    kind: "plan",
    label: "Plan the first habit",
    detail: "Add one daily habit or one planned reward.",
    consequence: "Planning starts the earn -> unlock -> spend loop before any spending decision.",
  };
}

function buildSpendableExplanation(state) {
  const summary = `${money(state.available)} unlocked`;
  if (state.available > 0) {
    return {
      summary,
      detail: `${money(state.available)} is spendable because Level ${state.rank.level}: ${state.rank.name} currently unlocks ${state.rank.unlock || "reward clearance"}.`,
    };
  }
  if (state.totalFund <= 0) {
    return {
      summary,
      detail: "Add funds first, then complete habits to earn clearance before spending.",
    };
  }
  if (state.upcoming) {
    return {
      summary,
      detail: `${formatNextUnlock(state)} Complete the next useful action to unlock more of the reward fund.`,
    };
  }
  return {
    summary,
    detail: "The vault has no spendable clearance right now. Complete a habit, mission, or boss habit to reopen the reward path.",
  };
}

function buildContractExplanation(contract, state) {
  if (contract.status === "redeemed") {
    return {
      summary: "Reward receipt created",
      detail: `${contract.name} has already been redeemed from earned clearance.`,
    };
  }
  if (contract.status === "available") {
    return {
      summary: "Ready to redeem",
      detail: `${contract.name} is ready to redeem because your current clearance covers Level ${contract.required_rank_level} and ${money(contract.cost)}.`,
    };
  }

  if (Number(contract.required_rank_level || 1) > Number(state.rank.level || 1)) {
    return {
      summary: "Rank locked",
      detail: `Reach Level ${contract.required_rank_level} before redeeming ${contract.name}. Current clearance is Level ${state.rank.level}.`,
    };
  }

  const shortfall = Math.max(0, Number(contract.cost || 0) - state.available);
  if (shortfall > 0) {
    return {
      summary: "Spendable locked",
      detail: `Earn ${money(shortfall)} more spendable clearance before redeeming ${contract.name}.`,
    };
  }

  return {
    summary: "Locked",
    detail: `${contract.name} is planned, but the vault has not marked it ready yet.`,
  };
}

function buildReceiptSummary(receipt) {
  const evidence = receipt.evidence?.[0]?.label || "current clearance";
  const rankName = receipt.rank_name || "current rank";
  return {
    summary: `${money(receipt.cost)} at ${rankName}`,
    detail: `${receipt.reward_name || "Reward"} used ${money(receipt.cost)} at ${rankName}, backed by ${evidence}.`,
  };
}

function buildComprehension(state) {
  const doneToday = state.habitContext?.completedCount ?? 0;
  const scheduledToday = state.habitContext?.scheduledCount ?? 0;
  const fundSource = state.fundSource || {};
  const fundSourceLabel = fundSource.kind === "findash"
    ? `FinDash ${fundSource.account_id}: ${fundSource.account_name || "Reward Fund"}`
    : "Local reward fund";

  return {
    loopSteps: [
      { label: "Today", detail: "Daily actions reset at midnight." },
      { label: "XP Bank", detail: "XP carries forward across days." },
      { label: "Clearance", detail: "Rank opens spendable reward money." },
    ],
    currentState: `Level ${state.rank.level}: ${state.rank.name} with ${state.totalXp.toLocaleString()} XP. ${formatNextUnlock(state)}`,
    resetSummary: {
      today: state.today || "Today",
      done: doneToday,
      scheduled: scheduledToday,
      detail: scheduledToday
        ? `${doneToday}/${scheduledToday} scheduled habits complete today. This count resets daily.`
        : "No scheduled habits today. The action zone will repopulate from today's schedule.",
    },
    xpSummary: {
      total: state.totalXp,
      detail: `${state.totalXp.toLocaleString()} lifetime XP stays in the vault. ${formatNextUnlock(state)}`,
    },
    fundSummary: {
      label: fundSourceLabel,
      detail: `${money(state.totalFund)} accounting balance, with ${money(state.available)} currently spendable.`,
    },
    primaryAction: buildPrimaryAction(state),
    spendable: buildSpendableExplanation(state),
    contractsById: indexById(state.contracts, (contract) => buildContractExplanation(contract, state)),
    receiptsById: indexById(state.receipts, buildReceiptSummary),
    emptyHabitDetail: "No daily habits yet. Add one habit to start earning XP, unlock clearance, then spend from the reward fund.",
    allClearDetail: "All scheduled habits are clear. Your next useful action is planning tomorrow's XP or redeeming an available reward.",
    noContractsDetail: "No planned rewards yet. Add one to decide what earned clearance should unlock before you spend.",
  };
}

export function formatRewardState(vault = {}, habitContext = {}) {
  vault = vault || {};
  const rank = vault.rank || FALLBACK_RANK;
  const upcoming = vault.next_rank || null;
  const totalXp = Number(vault.total_xp || 0);
  const remaining = upcoming ? Math.max(0, upcoming.min - totalXp) : 0;
  const missions = vault.missions || [];
  const contracts = vault.reward_contracts || [];
  const achievements = vault.achievements || [];
  const state = {
    rank,
    upcoming,
    totalXp,
    remaining,
    rankProgress: Number(vault.rank_progress || 0),
    totalFund: Number(vault.total_fund || 0),
    fundSource: vault.fund_source || { kind: "local", account_name: "Local reward fund" },
    available: Number(vault.available || 0),
    spentThisWeek: Number(vault.spent_this_week || 0),
    decayDays: Number(vault.decay_days || 0),
    missions,
    bossHabit: vault.boss_habit || null,
    comeback: vault.comeback || { active: false, completed_today: false },
    contracts,
    receipts: vault.receipts || [],
    achievements,
    nextActions: vault.next_actions || [],
    today: vault.today || null,
    habitContext,
    explanation: vault.explanation || null,
    completedMissions: missions.filter((mission) => mission.status === "complete").length,
    unlockedAchievements: achievements.filter((achievement) => achievement.unlocked).length,
  };
  return {
    ...state,
    comprehension: buildComprehension(state),
  };
}

export function detectLevelUp(previousVault, currentVault) {
  const previousLevel = previousVault?.rank?.level;
  const currentLevel = currentVault?.rank?.level;
  if (!previousLevel || !currentLevel || currentLevel <= previousLevel) return null;
  return {
    oldRank: previousVault.rank,
    newRank: currentVault.rank,
    nextRank: currentVault.next_rank || null,
  };
}

export function contractStatusLabel(status) {
  if (status === "available") return "AVAILABLE";
  if (status === "redeemed") return "REDEEMED";
  return "LOCKED";
}

export function missionPercent(mission) {
  if (!mission?.target) return 0;
  return Math.min(100, Math.round((Number(mission.progress || 0) / Number(mission.target)) * 100));
}

export function achievementSummary(achievements = []) {
  const unlocked = achievements.filter((achievement) => achievement.unlocked).length;
  return `${unlocked}/${achievements.length || 0}`;
}
