import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { extendLineSeries } from "../src/chart/lines";

const at = (time: string) => new Date(`2026-12-16T${time}:00`).getTime();
const END = at("23:59");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(at("20:00"));
});
afterEach(() => {
  vi.useRealTimers();
});

const extend = (
  data: [number, number | null][],
  chartType: "step" | "line",
  { compare = false, end = END } = {}
) => {
  const series = [{ id: "a", type: "line", data }];
  extendLineSeries(series as never, {
    displayEnd: end,
    compareDisplayEnd: end,
    extendMain: true,
    extendCompare: true,
    chartTypeOf: () => chartType,
    isCompare: () => compare,
  } as never);
  return series[0].data;
};

describe("extendLineSeries", () => {
  it.each(["step", "line"] as const)("draws the last state up to now: %s", (type) => {
    const data: [number, number][] = [[at("08:00"), 1], [at("08:05"), 0]];
    expect(extend(data, type)).toEqual([...data, [at("20:00"), 0]]);
  });

  it("ends the line where the state became unavailable", () => {
    expect(extend([[at("08:00"), 1], [at("09:00"), null]], "step")).toEqual([
      [at("08:00"), 1],
      [at("09:00"), 1],
      [at("09:00"), null],
    ]);
  });

  it("holds an aggregated value for its own bucket only", () => {
    const data: [number, number | null][] = [[at("17:00"), 4], [at("18:00"), null], [at("19:00"), null]];
    expect(extend(data, "step")).toEqual([
      [at("17:00"), 4],
      [at("18:00"), 4],
      [at("18:00"), null],
      [at("19:00"), null],
    ]);
  });

  it("does not put a point at now into a compared period", () => {
    const data: [number, number][] = [[at("08:00"), 1], [at("22:00"), 5]];
    expect(extend(data, "line", { compare: true })).toEqual(data);
    expect(extend(data, "step", { compare: true })).toEqual([...data, [END, 5]]);
  });

  it("reaches the end of a past range as a step chart", () => {
    expect(extend([[at("08:00"), 1]], "step", { end: at("12:00") })).toEqual([
      [at("08:00"), 1],
      [at("12:00"), 1],
    ]);
  });
});
