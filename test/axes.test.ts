import { beforeAll, describe, expect, it } from "vitest";

import { buildXAxis } from "../src/chart/axes";
import type { AggregationTarget } from "../src/config/types";
import { buildBucketSequence } from "../src/time/buckets";

beforeAll(() => {
  process.env.TZ = "Europe/Berlin";
});

const axisEnd = (first: string, last: string, aggregation: AggregationTarget) => {
  const start = new Date(`${first}T00:00:00`);
  const end = new Date(`${last}T23:59:59.999`);
  const buckets = buildBucketSequence(start.getTime(), end.getTime(), aggregation);
  const [axis] = buildXAxis({ start, end, aggregation, buckets, fallbackEnd: end.getTime() });
  return { max: Number(axis.max), buckets: buckets ?? [] };
};

describe("end of the time axis", () => {
  it.each<[string, string, string, AggregationTarget, string]>([
    ["a day by hours", "2026-12-16", "2026-12-16", "hour", "2026-12-16T23:59:59.999"],
    ["a week by hours", "2026-12-14", "2026-12-20", "hour", "2026-12-20T23:59:59.999"],
    ["a week by days", "2026-12-14", "2026-12-20", "day", "2026-12-20T00:00"],
    ["a week of raw history", "2026-12-14", "2026-12-20", "raw", "2026-12-20T23:59:59.999"],
    ["two months by days", "2026-11-01", "2026-12-31", "day", "2026-12-31T00:00"],
    ["three months by weeks", "2026-10-01", "2026-12-31", "week", "2026-12-28T00:00"],
    ["a year by months", "2026-01-01", "2026-12-31", "month", "2026-12-01T00:00"],
    ["one day as a single bucket", "2026-12-16", "2026-12-16", "day", "2026-12-16T23:59:59.999"],
  ])("%s", (_name, first, last, aggregation, expected) => {
    const { max, buckets } = axisEnd(first, last, aggregation);
    expect(max).toBe(new Date(expected).getTime());
    expect(buckets.filter((bucket) => bucket > max)).toEqual([]);
  });

  it.each<AggregationTarget>(["hour", "day"])("shows every bucket of 1 to 100 days by %s", (aggregation) => {
    for (let days = 1; days <= 100; days += 1) {
      const last = new Date(2026, 8, days, 12).toLocaleDateString("sv-SE");
      const { max, buckets } = axisEnd("2026-09-01", last, aggregation);
      expect(buckets.filter((bucket) => bucket > max)).toEqual([]);
    }
  });
});
