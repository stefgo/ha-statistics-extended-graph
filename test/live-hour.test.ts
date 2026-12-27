import { expect, it } from "vitest";

import { applyLiveHourPatch, buildLiveHourPatch, computeLiveHourWindow } from "../src/data/live-hour";

it("takes the last running total of the hour, not their sum", () => {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  const begin = new Date(start);
  begin.setHours(0);
  const window = computeLiveHourWindow(begin, undefined)!;
  const five = Array.from({ length: 12 }, (_, index) => ({
    start: window.fetchStart + index * 300_000,
    end: window.fetchStart + (index + 1) * 300_000,
    sum: 1000 + index,
    change: 1,
  }));
  const base = { "sensor.a": [] };
  const patch = buildLiveHourPatch(base, { "sensor.a": five } as never, window, ["sensor.a"])!;
  const values = applyLiveHourPatch(base, patch)["sensor.a"];
  expect(values[values.length - 1].sum).toBeLessThanOrEqual(1011);
  expect(values[values.length - 1].sum).toBeGreaterThanOrEqual(1000);
});
