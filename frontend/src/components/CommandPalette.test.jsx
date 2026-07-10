import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CommandPalette from "./CommandPalette.jsx";

function renderPalette(overrides = {}) {
  const props = {
    open: true,
    onClose: vi.fn(),
    setView: vi.fn(),
    setFocus: vi.fn(),
    focus: false,
    habits: [{ id: "h1", name: "Write", scheduled_today: true, done: false, streak: 4 }],
    tasks: [{ id: "t1", title: "Plan week", status: "open", priority_label: "High" }],
    goals: [{ id: "g1", title: "Launch HabitVault" }],
    onCheckin: vi.fn(),
    onTaskToggle: vi.fn(),
    onQuickAdd: vi.fn(),
    ...overrides,
  };
  render(<CommandPalette {...props} />);
  return props;
}

describe("CommandPalette", () => {
  it("runs navigation commands and closes the palette", () => {
    const props = renderPalette();

    fireEvent.click(screen.getByRole("option", { name: /go to calendar/i }));

    expect(props.setView).toHaveBeenCalledWith("calendar");
    expect(props.onClose).toHaveBeenCalled();
  });

  it("runs quick add from actions", () => {
    const props = renderPalette();

    fireEvent.click(screen.getByRole("option", { name: /quick add calendar event/i }));

    expect(props.onQuickAdd).toHaveBeenCalled();
    expect(props.onClose).toHaveBeenCalled();
  });

  it("filters and completes an available habit", () => {
    const props = renderPalette();

    fireEvent.change(screen.getByLabelText("Command palette search"), { target: { value: "write" } });
    fireEvent.click(screen.getByRole("option", { name: /complete: write/i }));

    expect(props.onCheckin).toHaveBeenCalledWith("h1", { status: "completed" });
    expect(props.onClose).toHaveBeenCalled();
  });
});
