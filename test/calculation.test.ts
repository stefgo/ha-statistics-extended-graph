import { describe, expect, it, vi } from "vitest";

import type { AggregationTarget, CalculationTermConfig, StatisticType } from "../src/config/types";
import type { OnceLogger } from "../src/core/logger";
import type { StatisticValue } from "../src/data/statistics";
import { evaluateCalculation } from "../src/series/calculation";

const HOUR = 3_600_000;
const logger = { warnOnce: vi.fn() } as unknown as OnceLogger;

/** One entry per hour; `null` leaves the hour out, as the recorder does. */
const hours = (values: (number | null)[], type: StatisticType): StatisticValue[] =>
  values.flatMap((value, hour) =>
    value === null ? [] : [{ start: hour * HOUR, end: (hour + 1) * HOUR, [type]: value }]
  );

const evaluate = (
  a: (number | null)[],
  b: (number | null)[],
  type: StatisticType = "change",
  second: Partial<CalculationTermConfig> = {},
  period: AggregationTarget = "hour"
) => {
  const calculation = { terms: [{ statistic_id: "a" }, { statistic_id: "b", ...second }] };
  const result = evaluateCalculation(
    { stat_type: type, calculation },
    calculation,
    { a: hours(a, type), b: hours(b, type) },
    0,
    { period },
    logger
  );
  return (result?.values ?? []).map((value) => [value.start / HOUR, value[type]]);
};

describe("a term without a value", () => {
  it("adds nothing to an amount, whichever term it is", () => {
    const expected = [[0, 5], [1, 4], [2, 2], [3, 2], [4, 3]];
    expect(evaluate([3, 2, null, null, 1], [2, 2, 2, 2, 2])).toEqual(expected);
    expect(evaluate([2, 2, 2, 2, 2], [3, 2, null, null, 1])).toEqual(expected);
  });

  it.each<StatisticType>(["sum", "state"])("keeps the last reading of %s", (type) => {
    expect(evaluate([10, null, 12], [1, 2, 3], type)).toEqual([[0, 11], [1, 12], [2, 15]]);
  });

  it.each<StatisticType>(["mean", "min", "max"])("leaves a gap for %s", (type) => {
    const subtract = { operation: "subtract" } as const;
    expect(evaluate([20, null, 22], [5, 5, 5], type, subtract)).toEqual([[0, 15], [1, null], [2, 17]]);
  });

  it("counts as zero when it has no data at all", () => {
    expect(evaluate([], [5, 5], "mean")).toEqual([[0, 5], [1, 5]]);
  });

  it("follows the statistic type of the term", () => {
    expect(evaluate([1, 1], [2, null], "change", { stat_type: "change" })).toEqual([[0, 3], [1, 1]]);
  });
});

it("keeps raw history at the time of the sample", () => {
  expect(evaluate([10, null, null, 12], [null, 1, 2, null], "state", {}, "raw")).toEqual([
    [0, 10],
    [1, 11],
    [2, 12],
    [3, 14],
  ]);
});

it("joins a running hour whose end differs between statistics", () => {
  const calculation = { terms: [{ statistic_id: "a" }, { statistic_id: "b" }] };
  const result = evaluateCalculation(
    { calculation },
    calculation,
    {
      a: [{ start: 0, end: HOUR / 2, change: 1 }],
      b: [{ start: 0, end: HOUR, change: 2 }],
    },
    0,
    { period: "hour" },
    logger
  );
  expect(result?.values).toHaveLength(1);
  expect(result?.values[0]).toMatchObject({ start: 0, end: HOUR, change: 3 });
});
