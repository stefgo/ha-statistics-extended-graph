import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { resolveTimespan } from "../src/time/timespan";

beforeEach(() => {
  process.env.TZ = "Europe/Berlin";
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

it.each([
  ["2026-02-10T10:30", "2026-01-01T00:00", "2026-01-31T23:59:59.999"],
  ["2026-04-10T10:30", "2026-03-01T00:00", "2026-03-31T23:59:59.999"],
  ["2026-12-10T10:30", "2026-11-01T00:00", "2026-11-30T23:59:59.999"],
])("shows all of last month on %s", (now, start, end) => {
  vi.setSystemTime(new Date(now));
  const range = resolveTimespan({ mode: "relative", period: "month", offset: -1 });
  expect(range).toEqual({ start: new Date(start), end: new Date(end) });
});

it("leaves out the day that begins at a fixed end", () => {
  const range = resolveTimespan({
    mode: "fixed",
    start: "2024-01-01T00:00:00",
    end: "2024-02-01T00:00:00",
  });
  expect(range?.end).toEqual(new Date("2024-01-31T23:59:59.999"));
});
