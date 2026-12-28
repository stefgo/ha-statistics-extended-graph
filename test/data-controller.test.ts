import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GraphDataController } from "../src/core/data-controller";

const HOUR = 3_600_000;
const NOW = new Date("2026-12-16T10:30:00+01:00");

type Message = Record<string, any>;

const setup = (config: Message, answer: (message: Message) => unknown, stream?: () => unknown) => {
  const calls: { at: number; message: Message }[] = [];
  const subscriptions: Message[] = [];
  const collections: Message = {};
  const hass = {
    config: { version: "2026.12.3" },
    panelUrl: "lovelace",
    connection: {
      ...collections,
      subscribeMessage: async (_callback: unknown, message: Message) => {
        subscriptions.push(message);
        return stream ? stream() : () => {};
      },
    } as Message,
    callWS: async (message: Message) => {
      calls.push({ at: Date.now(), message });
      if (message.type === "recorder/get_statistics_metadata") {
        return [];
      }
      return answer(message);
    },
  };
  const controller = new GraphDataController(() => {});
  controller.setConfig(config as never);
  const statistics = () =>
    calls.filter(({ message }) => message.type === "recorder/statistics_during_period");
  return { controller, hass, calls, statistics, subscriptions };
};

const bucket = (start: string | number, change: number) => {
  const at = new Date(start).getTime();
  return { start: at, end: at + HOUR, change, sum: change, state: change };
};

beforeEach(() => {
  process.env.TZ = "Europe/Berlin";
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubGlobal("window", globalThis);
  (["log", "warn", "error", "info", "debug"] as const).forEach((level) =>
    vi.spyOn(console, level).mockImplementation(() => {})
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("auto refresh", () => {
  const loads = async (timespan: Message, aggregation: string, hours: number) => {
    const { controller, hass, statistics } = setup(
      { timespan, aggregation: { manual: aggregation }, series: [{ statistic_id: "sensor.a" }] },
      () => ({ "sensor.a": [bucket("2026-12-16T00:00:00+01:00", 1)] })
    );
    controller.setHass(hass as never);
    controller.connect();
    await vi.advanceTimersByTimeAsync(5_000);
    const before = statistics().length;
    await vi.advanceTimersByTimeAsync(hours * HOUR);
    controller.disconnect();
    return statistics().length - before;
  };

  it.each([
    [{ mode: "relative", period: "month" }, "day"],
    [{ mode: "relative", period: "year" }, "month"],
    [{ mode: "relative", period: "last_30_days" }, "day"],
    [{ mode: "relative", period: "last_12_months" }, "month"],
    [{ mode: "fixed" }, "hour"],
  ])("reloads a running range every hour: %j by %s", async (timespan, aggregation) => {
    expect(await loads(timespan, aggregation, 5)).toBe(5);
  });

  it("leaves a fixed range that has ended alone", async () => {
    const range = { mode: "fixed", start: "2026-12-01", end: "2026-12-10" };
    expect(await loads(range, "day", 30)).toBe(0);
  });
});

describe("raw history", () => {
  const config = (start: string, end: string) => ({
    timespan: { mode: "fixed", start, end },
    aggregation: { manual: "raw" },
    series: [{ statistic_id: "sensor.a" }],
  });
  const states = { "sensor.a": [{ s: "1", lu: new Date("2026-12-01T10:00:00").getTime() / 1000 }] };

  it("does not subscribe to a range that has ended", async () => {
    const { controller, hass, subscriptions, calls } = setup(
      config("2026-12-01T00:00:00", "2026-12-01T23:59:59"),
      () => states
    );
    controller.setHass(hass as never);
    controller.connect();
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    controller.disconnect();
    expect(subscriptions).toHaveLength(0);
    expect(calls.filter(({ message }) => message.type.startsWith("history/"))).toHaveLength(1);
  });

  it("subscribes to a running range", async () => {
    const { controller, hass, subscriptions } = setup(
      config("2026-12-01T00:00:00", "2026-12-20T00:00:00"),
      () => states
    );
    controller.setHass(hass as never);
    controller.connect();
    await vi.advanceTimersByTimeAsync(5_000);
    controller.disconnect();
    expect(subscriptions).toHaveLength(1);
  });

  it("does not hammer the recorder when the subscription fails", async () => {
    const { controller, hass, calls } = setup(
      config("2026-12-01T00:00:00", "2026-12-20T00:00:00"),
      () => states,
      () => {
        throw new Error("no stream");
      }
    );
    controller.setHass(hass as never);
    controller.connect();
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    controller.disconnect();
    const history = calls.filter(({ message }) => message.type.startsWith("history/"));
    expect(history.length).toBeLessThanOrEqual(22);
  });
});

it("drops a late estimate of the current hour after the range changed", async () => {
  const day = (offset: number) => ({
    timespan: { mode: "relative", period: "day", offset },
    aggregation: { manual: "hour", compute_current_hour: true },
    series: [{ statistic_id: "sensor.a" }],
  });
  const { controller, hass } = setup(day(0), async (message) => {
    if (message.period === "5minute") {
      await new Promise((resolve) => setTimeout(resolve, 4_000));
      return { "sensor.a": [bucket("2026-12-16T10:00:00+01:00", 9)] };
    }
    return { "sensor.a": [bucket(message.start_time, 1)] };
  });
  controller.setHass(hass as never);
  controller.connect();
  await vi.advanceTimersByTimeAsync(1_500);
  controller.setConfig(day(-1) as never);
  await vi.advanceTimersByTimeAsync(10_000);
  const starts = controller.snapshot.main.statistics!["sensor.a"].map((entry) => entry.start);
  controller.disconnect();
  expect(starts).toEqual([new Date("2026-12-15T00:00:00+01:00").getTime()]);
});

describe("a failed request of a shifted series", () => {
  const run = async (failing: (attempt: number) => boolean) => {
    let attempt = 0;
    const { controller, hass, statistics } = setup(
      {
        timespan: { mode: "relative", period: "month" },
        aggregation: { manual: "day" },
        series: [
          { statistic_id: "sensor.a" },
          { statistic_id: "sensor.a", time_offset: { value: -1, unit: "year" } },
        ],
      },
      (message) => {
        if (message.start_time.startsWith("2025")) {
          attempt += 1;
          if (failing(attempt)) {
            throw new Error("busy");
          }
        }
        return { "sensor.a": [bucket(message.start_time, 1)] };
      }
    );
    controller.setHass(hass as never);
    controller.connect();
    return { controller, statistics };
  };

  it("is retried within seconds", async () => {
    const { controller } = await run((attempt) => attempt === 1);
    await vi.advanceTimersByTimeAsync(15_000);
    const size = controller.snapshot.shiftedStatistics.size;
    controller.disconnect();
    expect(size).toBe(1);
  });

  it("keeps what is on screen, and backs off", async () => {
    const { controller, statistics } = await run((attempt) => attempt > 1);
    await vi.advanceTimersByTimeAsync(HOUR);
    const before = statistics().length;
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    const size = controller.snapshot.shiftedStatistics.size;
    controller.disconnect();
    expect(size).toBe(1);
    expect(statistics().length - before).toBeLessThanOrEqual(22);
  });
});

describe("a range selected while something fails", () => {
  const config = (day: string, aggregation: string, extra: Message[] = []) => ({
    timespan: { mode: "fixed", start: `2026-12-${day}T00:00:00`, end: "2026-12-20T00:00:00" },
    aggregation: { manual: aggregation },
    series: [{ statistic_id: "sensor.a" }, ...extra],
  });
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  /** Selects December 2 and returns how long it takes to arrive. */
  const change = async (
    controller: GraphDataController,
    next: ReturnType<typeof config>
  ): Promise<number> => {
    const since = Date.now();
    const wanted = new Date("2026-12-02T00:00:00").getTime();
    controller.setConfig(next as never);
    while (controller.snapshot.main.range?.start !== wanted && Date.now() - since < 120_000) {
      await vi.advanceTimersByTimeAsync(50);
    }
    return Date.now() - since;
  };

  it("is not put off by the retry of a shifted series", async () => {
    const offset = [{ statistic_id: "sensor.a", time_offset: { value: -1, unit: "year" } }];
    const { controller, hass, calls } = setup(config("01", "day", offset), async (message) => {
      await wait(2_000);
      if (message.start_time.startsWith("2025")) {
        throw new Error("busy");
      }
      return { "sensor.a": [bucket(message.start_time, 1)] };
    });
    controller.setHass(hass as never);
    controller.connect();
    await vi.advanceTimersByTimeAsync(100_000);
    const before = calls.length;
    while (calls.length === before) {
      await vi.advanceTimersByTimeAsync(10);
    }
    const took = await change(controller, config("02", "day", offset));
    controller.disconnect();
    expect(took).toBeLessThan(10_000);
  });

  it("is not put off by the retry of the main request", async () => {
    const { controller, hass, calls } = setup(config("01", "day"), async (message) => {
      await wait(2_000);
      if (message.start_time.startsWith("2026-11-30")) {
        throw new Error("busy");
      }
      return { "sensor.a": [bucket(message.start_time, 1)] };
    });
    controller.setHass(hass as never);
    controller.connect();
    while (calls.length < 2) {
      await vi.advanceTimersByTimeAsync(10);
    }
    const took = await change(controller, config("02", "day"));
    controller.disconnect();
    expect(took).toBeLessThan(6_000);
  });

  it("is not put off by a live stream that fails late", async () => {
    const { controller, hass, calls } = setup(
      config("01", "raw"),
      () => ({ "sensor.a": [{ s: "1", lu: Date.now() / 1000 - 3600 }] }),
      async () => {
        await wait(300);
        throw new Error("no stream");
      }
    );
    controller.setHass(hass as never);
    controller.connect();
    while (!calls.some(({ message }) => message.type.startsWith("history/"))) {
      await vi.advanceTimersByTimeAsync(10);
    }
    await vi.advanceTimersByTimeAsync(100);
    const took = await change(controller, config("02", "raw"));
    controller.disconnect();
    expect(took).toBeLessThan(2_000);
  });
});
