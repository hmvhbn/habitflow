import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Dashboard from "./Dashboard.jsx";
import { api } from "../api.js";

vi.mock("../api.js", () => ({
  api: {
    vault: vi.fn(),
    vaultBoss: vi.fn(),
    vaultComebackComplete: vi.fn(),
    rewardContractCreate: vi.fn(),
    rewardContractRedeem: vi.fn(),
    vaultFund: vi.fn(),
    vaultSpend: vi.fn(),
  },
}));

const vaultPayload = {
  total_fund: 500,
  fund_source: { kind: "local", account_name: "Local reward fund", balance: 500 },
  available: 50,
  spent_this_week: 0,
  total_xp: 620,
  rank_progress: 12,
  rank: { level: 2, name: "Achiever", min: 501, unlock: "10% fund access" },
  next_rank: { level: 3, name: "Master", min: 1501, unlock: "25% fund access" },
  missions: [
    { id: "daily-first-check", title: "Start the vault loop", description: "Complete one scheduled habit.", status: "complete", progress: 1, target: 1 },
    { id: "weekly-boss", title: "Weekly boss habit", description: "Complete Write this week.", status: "active", progress: 0, target: 1 },
  ],
  boss_habit: { selected: true, habit_id: "h1", habit_name: "Write", status: "active" },
  comeback: { active: true, completed_today: false, title: "Comeback path ready", message: "XP drift is active. Complete one recovery action to restart momentum." },
  reward_contracts: [{ id: "rc1", name: "Cafe reward", cost: 20, required_rank_level: 2, status: "available" }],
  receipts: [],
  achievements: [{ key: "first_rank_up", title: "First Clearance Upgrade", unlocked: true }],
  transactions: [],
  next_actions: [{ kind: "habit", label: "Write", detail: "+20 XP base" }],
};

describe("Dashboard reward workflow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.vault.mockResolvedValue(vaultPayload);
    api.vaultBoss.mockResolvedValue(vaultPayload);
    api.vaultComebackComplete.mockResolvedValue({ ...vaultPayload, comeback: { ...vaultPayload.comeback, completed_today: true, active: false } });
    api.rewardContractCreate.mockResolvedValue(vaultPayload);
    api.rewardContractRedeem.mockResolvedValue({
      ...vaultPayload,
      receipts: [{ id: "rr1", reward_name: "Cafe reward", cost: 20, rank_name: "Achiever", evidence: [{ label: "Write" }] }],
      reward_contracts: [{ ...vaultPayload.reward_contracts[0], status: "redeemed" }],
    });
  });

  it("renders mission, comeback, boss, achievement, and reward contract state from vault", async () => {
    render(<Dashboard data={{ weekly: [] }} habits={[{ id: "h1", name: "Write", scheduled_today: true, done: false, difficulty: "medium" }]} />);

    expect(await screen.findByText("Level 2: Achiever")).toBeInTheDocument();
    expect(screen.getByLabelText("Reward loop summary")).toHaveTextContent("Daily actions reset at midnight");
    expect(screen.getByLabelText("Reward loop summary")).toHaveTextContent("XP DOES NOT RESET");
    expect(screen.getByLabelText("Reward loop summary")).toHaveTextContent("Logging recovery protects your XP path");
    expect(screen.getByText("Start the vault loop")).toBeInTheDocument();
    expect(screen.getAllByText("Comeback path ready").length).toBeGreaterThan(0);
    expect(screen.getByText("Cafe reward")).toBeInTheDocument();
    expect(screen.getByText(/Cafe reward is ready to redeem/)).toBeInTheDocument();
    expect(screen.getByText("First Clearance Upgrade")).toBeInTheDocument();
  });

  it("shows the earned XP consequence after completing a hard habit", async () => {
    const onCheckin = vi.fn().mockResolvedValue(undefined);
    render(<Dashboard
      data={{ weekly: [] }}
      habits={[{ id: "h2", name: "Run", scheduled_today: true, done: false, difficulty: "hard" }]}
      onCheckin={onCheckin}
    />);

    fireEvent.click(await screen.findByRole("button", { name: /Run/i }));

    await waitFor(() => expect(onCheckin).toHaveBeenCalledWith("h2", { status: "completed" }));
    expect(await screen.findByText('Earned 30 XP from "Run" toward the next unlock and spendable rewards.')).toBeInTheDocument();
  });

  it("explains the loop when there are no daily habits", async () => {
    api.vault.mockResolvedValue({ ...vaultPayload, comeback: { active: false }, next_actions: [] });
    render(<Dashboard data={{ weekly: [] }} habits={[]} />);

    expect(await screen.findByText(/No daily habits yet/)).toHaveTextContent("earn");
    expect(screen.getAllByText(/Plan the first habit/).length).toBeGreaterThan(0);
  });

  it("explains zero spendable clearance and disables quick spend", async () => {
    api.vault.mockResolvedValue({
      ...vaultPayload,
      available: 0,
      total_xp: 480,
      rank: { level: 1, name: "Novice", min: 0, unlock: "Base essentials only" },
      next_rank: { level: 2, name: "Achiever", min: 501, unlock: "10% fund access" },
      comeback: { active: false },
      next_actions: [{ kind: "habit", label: "Write", detail: "+20 XP base" }],
    });
    render(<Dashboard data={{ weekly: [] }} habits={[{ id: "h1", name: "Write", scheduled_today: true, done: false, difficulty: "medium" }]} />);

    await waitFor(() => expect(screen.getAllByText(/21 XP to Level 2/).length).toBeGreaterThan(0));
    expect(screen.getByRole("button", { name: /claim/i })).toBeDisabled();
  });

  it("shows FinDash as the reward fund source and removes manual fund injection", async () => {
    api.vault.mockResolvedValue({
      ...vaultPayload,
      total_fund: 1245,
      fund_source: {
        kind: "findash",
        account_id: "1245",
        account_name: "Reward Fund",
        balance: 1245,
        fetched_at: "2026-07-10T01:00:00",
      },
      comeback: { active: false },
    });
    render(<Dashboard data={{ weekly: [] }} habits={[{ id: "h1", name: "Write", scheduled_today: true, done: false, difficulty: "medium" }]} />);

    expect(await screen.findByText("FinDash balance")).toBeInTheDocument();
    expect(screen.getByText(/Synced from FinDash account 1245/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Add money to total locked fund")).not.toBeInTheDocument();
  });

  it("explains locked rewards, receipts, and keeps quick spend separate", async () => {
    api.vault.mockResolvedValue({
      ...vaultPayload,
      reward_contracts: [{ id: "rc2", name: "Dinner", cost: 80, required_rank_level: 3, status: "locked" }],
      receipts: [{ id: "rr1", reward_name: "Cafe reward", cost: 20, rank_name: "Achiever", evidence: [{ label: "Write" }] }],
      comeback: { active: false },
    });
    render(<Dashboard data={{ weekly: [] }} habits={[{ id: "h1", name: "Write", scheduled_today: true, done: false, difficulty: "medium" }]} />);

    expect(await screen.findByText("Dinner")).toBeInTheDocument();
    expect(screen.getByText(/Reach Level 3/)).toBeInTheDocument();
    expect(screen.getByText("Cafe reward used $20 at Achiever, backed by Write.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /claim/i })).toBeEnabled();
  });

  it("uses an all-clear planning fallback when scheduled habits are complete", async () => {
    api.vault.mockResolvedValue({ ...vaultPayload, comeback: { active: false }, next_actions: [] });
    render(<Dashboard data={{ weekly: [] }} habits={[{ id: "h1", name: "Write", scheduled_today: true, done: true, difficulty: "medium" }]} />);

    const primary = await screen.findByLabelText("Primary next action");
    expect(within(primary).getByText("Plan tomorrow's XP")).toBeInTheDocument();
    expect(primary).toHaveTextContent("All scheduled habits are clear today");
  });

  it("creates and redeems planned rewards while keeping quick spend available", async () => {
    render(<Dashboard data={{ weekly: [] }} habits={[{ id: "h1", name: "Write", scheduled_today: true, done: false, difficulty: "medium" }]} />);

    fireEvent.change(await screen.findByLabelText("Reward name"), { target: { value: "Book" } });
    fireEvent.change(screen.getByLabelText("Reward cost"), { target: { value: "12" } });
    fireEvent.click(screen.getByLabelText("Create reward contract"));

    await waitFor(() => expect(api.rewardContractCreate).toHaveBeenCalledWith({ name: "Book", cost: 12, required_rank_level: 1 }));

    fireEvent.click(screen.getByText("Redeem"));
    await waitFor(() => expect(api.rewardContractRedeem).toHaveBeenCalledWith("rc1"));

    expect(screen.getByRole("button", { name: /claim/i })).toBeEnabled();
  });

  it("selects a boss habit and logs comeback recovery", async () => {
    render(<Dashboard data={{ weekly: [] }} habits={[{ id: "h1", name: "Write", scheduled_today: true, done: false, difficulty: "medium" }]} />);

    fireEvent.change(await screen.findByLabelText("Select weekly boss habit"), { target: { value: "h1" } });
    fireEvent.click(screen.getByLabelText("Save weekly boss habit"));
    await waitFor(() => expect(api.vaultBoss).toHaveBeenCalledWith("h1"));

    fireEvent.click(screen.getByRole("button", { name: "Log recovery" }));
    await waitFor(() => expect(api.vaultComebackComplete).toHaveBeenCalled());
  });
});
