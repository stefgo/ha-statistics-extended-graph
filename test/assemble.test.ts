import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { assembleChart } from "../src/chart/assemble";
import { toTuple } from "../src/chart/lines";
import { GraphDataController } from "../src/core/data-controller";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

beforeEach(() => {
  process.env.TZ = "Europe/Berlin";
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Loads the config with daily answers and returns the drawn values per line. */
const drawn = async (config: Record<string, any>, buckets: (message: any) => number[]) => {
  const hass = {
    config: { version: "2026.12.3" },
    locale: { language: "en" },
    states: {},
    connection: {},
    callWS: async (message: any) =>
      message.type === "recorder/get_statistics_metadata"
        ? []
        : {
            "sensor.a": buckets(message).map((start) => ({ start, end: start + DAY, change: 5 })),
          },
  };
  const controller = new GraphDataController(() => {});
  controller.setConfig(config as never);
  controller.setHass(hass as never);
  controller.connect();
  await vi.advanceTimersByTimeAsync(3_000);
  const chart = assembleChart({
    hass,
    config,
    snapshot: controller.snapshot,
    computedStyle: { getPropertyValue: () => "" },
    darkMode: false,
    logger: { warnOnce: () => {} },
  } as never);
  controller.disconnect();
  return chart!.series
    .filter((serie) => serie.type === "line")
    .map((serie) => serie.data!.filter((point) => typeof toTuple(point)?.[1] === "number").length);
};

/** Days as cut by a server whose midnight is `hours` after the one in Berlin. */
const days = (hours: number) => (message: any) => {
  const from = new Date(message.start_time).getTime();
  const result: number[] = [];
  let at = new Date("2026-11-01T00:00:00+01:00").getTime() + hours * HOUR;
  for (; at < Date.now(); at += DAY) {
    if (at + DAY > from) {
      result.push(at);
    }
  }
  return result;
};

describe("a constant line next to daily values", () => {
  const constant = { name: "Target", chart_type: "line", calculation: { terms: [{ constant: 3 }] } };

  it.each([
    ["10:30", 0, "last_7_days", 8],
    ["16:00", 0, "last_7_days", 8],
    ["16:00", 0, "last_30_days", 31],
    ["16:00", 6, "last_7_days", 8],
    ["16:00", 6, "last_30_days", 31],
  ])("keeps every day at %s, server %i hours off, %s", async (time, hours, period, count) => {
    vi.setSystemTime(new Date(`2026-12-16T${time}:00+01:00`));
    const config = {
      timespan: { mode: "relative", period },
      aggregation: { manual: "day" },
      series: [{ statistic_id: "sensor.a", chart_type: "line" }, constant],
    };
    expect(await drawn(config, days(hours))).toEqual([count, count]);
  });

  it("goes on where no day was delivered yet", async () => {
    vi.setSystemTime(new Date("2026-12-16T16:00:00+01:00"));
    const config = {
      timespan: { mode: "relative", period: "month" },
      aggregation: { manual: "day" },
      series: [{ statistic_id: "sensor.a", chart_type: "line" }, constant],
    };
    expect(await drawn(config, days(6))).toEqual([16, 31]);
  });
});

it("keeps the main line when an offset in hours crosses a clock change", async () => {
  vi.setSystemTime(new Date("2026-10-28T16:00:00+01:00"));
  const config = {
    timespan: { mode: "fixed", start: "2026-10-20T00:00:00", end: "2026-10-29T00:00:00" },
    aggregation: { manual: "day" },
    series: [
      { statistic_id: "sensor.a", chart_type: "line" },
      { statistic_id: "sensor.a", chart_type: "line", time_offset: { value: -168, unit: "hour" } },
    ],
  };
  const local = (message: any) => {
    const result: number[] = [];
    for (let day = 1; day <= 28; day += 1) {
      const at = new Date(2026, 9, day).getTime();
      if (at >= new Date(message.start_time).getTime() && at < new Date(message.end_time).getTime()) {
        result.push(at);
      }
    }
    return result;
  };
  expect((await drawn(config, local))[0]).toBe(9);
});
