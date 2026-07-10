import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./api.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("api wrapper", () => {
  it("encodes block date query parameters", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 204,
      headers: new Headers(),
    });

    await api.blocks("2026-07-10&extra=true");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/blocks?date=2026-07-10%26extra%3Dtrue",
      expect.objectContaining({ method: "GET" }),
    );
  });
});
