import { expect, it, vi } from "vitest";

import { warnAboutMixedUnits } from "../src/series/units";

const metadata = {
  "sensor.wh": { unit_class: "energy", display_unit_of_measurement: "Wh" },
  "sensor.kwh": { unit_class: "energy", display_unit_of_measurement: "kWh" },
  "sensor.eur": { unit_class: null, display_unit_of_measurement: "EUR" },
};
const warnings = (series: unknown[]) => {
  const warnOnce = vi.fn();
  warnAboutMixedUnits(series as never, metadata as never, { warnOnce } as never);
  return warnOnce.mock.calls.length;
};
const calculation = (...terms: unknown[]) => [{ name: "x", calculation: { terms } }];
const wh = { statistic_id: "sensor.wh" };
const kwh = { statistic_id: "sensor.kwh" };

it("hints at Wh and kWh in one calculation or stack", () => {
  expect(warnings(calculation(wh, kwh))).toBe(1);
  expect(warnings([{ ...wh, stack: "a" }, { ...kwh, stack: "a" }])).toBe(1);
});

it("stays silent where nothing is mixed or multiply evens it out", () => {
  expect(warnings(calculation(kwh, { statistic_id: "sensor.eur", operation: "multiply" }))).toBe(0);
  expect(warnings(calculation(wh, { ...kwh, multiply: 1000 }))).toBe(0);
  expect(warnings([{ ...wh, stack: "a", multiply: 0.001 }, { ...kwh, stack: "a" }])).toBe(0);
  expect(warnings([{ ...wh, stack: "a" }, { ...kwh, stack: "b" }])).toBe(0);
});
