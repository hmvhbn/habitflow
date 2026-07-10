import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Calendar from "./Calendar.jsx";

describe("Calendar quick add", () => {
  it("opens the event options from quickAddSignal and submits a valid event payload", () => {
    const onEventCreate = vi.fn();
    render(<Calendar events={[]} onEventCreate={onEventCreate} onEventDelete={() => {}} quickAddSignal={1} />);

    expect(screen.getByText("All-day")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("New event title"), { target: { value: "Plan sprint" } });
    fireEvent.click(screen.getByRole("button", { name: "Add event" }));

    expect(onEventCreate).toHaveBeenCalledWith(expect.objectContaining({
      title: "Plan sprint",
      notes: "",
      all_day: false,
      color_tag: "#C2A868",
      recurrence_rule: "",
    }));
    expect(onEventCreate.mock.calls[0][0].start_datetime).toMatch(/T09:00:00$/);
    expect(onEventCreate.mock.calls[0][0].end_datetime).toMatch(/T10:00:00$/);
  });
});
