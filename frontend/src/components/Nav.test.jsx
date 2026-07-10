import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TopBar } from "./Nav.jsx";
import { api } from "../api.js";

vi.mock("../api.js", () => ({
  api: {
    vault: vi.fn(),
  },
}));

const noviceVault = {
  total_xp: 480,
  rank_progress: 95,
  available: 0,
  rank: { level: 1, name: "Novice", min: 0, unlock: "Base essentials only" },
  next_rank: { level: 2, name: "Achiever", min: 501, unlock: "10% fund access" },
  missions: [{ id: "daily", title: "Start the vault loop", status: "active" }],
  next_actions: [{ kind: "habit", label: "Write", detail: "+20 XP base" }],
  achievements: [],
  comeback: { active: false },
  boss_habit: { status: "unset" },
};

const achieverVault = {
  ...noviceVault,
  total_xp: 530,
  rank: { level: 2, name: "Achiever", min: 501, unlock: "10% fund access" },
  next_rank: { level: 3, name: "Master", min: 1501, unlock: "25% fund access" },
};

describe("TopBar EXP system", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens the EXP modal with backend vault state and next actions", async () => {
    api.vault.mockResolvedValue(noviceVault);
    render(<TopBar focus={false} setFocus={() => {}} data={{}} habits={[]} />);

    fireEvent.click(screen.getByLabelText("Open EXP system"));

    expect(await screen.findByText("Level 1: Novice")).toBeInTheDocument();
    const loop = screen.getByLabelText("EXP reward loop summary");
    expect(loop).toHaveTextContent("Complete habits for XP");
    expect(loop).toHaveTextContent("21 XP to Level 2: Achiever");
    expect(within(loop).getByText("Write")).toBeInTheDocument();
    expect(loop).toHaveTextContent("Write earns +20 XP base toward the next unlock");
    expect(screen.getByText("+20 XP base")).toBeInTheDocument();
  });

  it("uses planning language when there is no vault action yet", async () => {
    api.vault.mockResolvedValue({ ...noviceVault, next_actions: [], comeback: { active: false } });
    render(<TopBar focus={false} setFocus={() => {}} data={{}} habits={[]} />);

    fireEvent.click(screen.getByLabelText("Open EXP system"));

    const loop = await screen.findByLabelText("EXP reward loop summary");
    expect(loop).toHaveTextContent("Plan the first habit");
    expect(loop).toHaveTextContent("starts the earn -> unlock -> spend loop");
  });

  it("uses comeback language as the primary EXP action", async () => {
    api.vault.mockResolvedValue({
      ...noviceVault,
      comeback: { active: true, completed_today: false, title: "Comeback path ready", message: "Complete one recovery action." },
      next_actions: [{ kind: "habit", label: "Write", detail: "+20 XP base" }],
    });
    render(<TopBar focus={false} setFocus={() => {}} data={{}} habits={[{ id: "h1", scheduled_today: true, done: false }]} />);

    fireEvent.click(screen.getByLabelText("Open EXP system"));

    const loop = await screen.findByLabelText("EXP reward loop summary");
    expect(loop).toHaveTextContent("Comeback path ready");
    expect(loop).toHaveTextContent("protects your XP path");
  });

  it("shows a dismissible level-up ceremony when rank increases", async () => {
    api.vault.mockResolvedValueOnce(noviceVault).mockResolvedValueOnce(achieverVault);
    const { rerender } = render(<TopBar focus={false} setFocus={() => {}} data={{}} habits={[]} />);

    await waitFor(() => expect(api.vault).toHaveBeenCalledTimes(1));
    rerender(<TopBar focus={false} setFocus={() => {}} data={{}} habits={[{ id: "h1", done: true }]} />);

    expect(await screen.findByText(/Level 1: Novice to Level 2: Achiever/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(screen.queryByText(/Level 1: Novice to Level 2: Achiever/)).not.toBeInTheDocument();
  });
});
