import { endOfDay, startOfDay } from "date-fns";
import type { RelativePeriod, TimespanConfig } from "../config/types";
import {
  calendarRange,
  closeEnd,
  floorToMinutes,
  isCalendarPeriod,
  parseMoment,
  rollingRange,
} from "../shared/time-range";
import type { ClosedRange } from "../shared/time-range";

export interface TimeRange {
  start: Date;
  end?: Date;
}

export const DEFAULT_TIMESPAN: TimespanConfig = { mode: "energy" };

export const todayRange = (): ClosedRange => calendarRange("day", new Date());

const normalizeCount = (count: number | undefined): number =>
  typeof count === "number" && Number.isInteger(count) && count >= 1 ? count : 1;

/**
 * Rolling windows are anchored to a rounded "now" so the range only moves when
 * the aligned time advances - otherwise every render would refetch.
 */
const roundedNow = (period: RelativePeriod): Date => {
  const now = new Date();
  switch (period) {
    case "last_60_minutes":
    case "last_24_hours":
      return floorToMinutes(now, 1);
    case "last_7_days":
    case "last_30_days":
      if (now.getMinutes() >= 20) {
        now.setHours(now.getHours() + 1);
      }
      now.setMinutes(20, 0, 0);
      return now;
    case "last_12_months":
      now.setHours(0, 0, 0, 0);
      return now;
    default:
      return now;
  }
};

const resolveFixedPeriod = (start?: string, end?: string): TimeRange => {
  const startDate = start ? parseMoment(start, "start") : startOfDay(new Date());
  if (Number.isNaN(startDate.getTime())) {
    throw new Error("Invalid start date in fixed timespan configuration");
  }
  const endDate = end ? parseMoment(end, "end") : endOfDay(startDate);
  if (Number.isNaN(endDate.getTime())) {
    throw new Error("Invalid end date in fixed timespan configuration");
  }
  return { start: startDate, end: closeEnd(endDate) };
};

/**
 * Resolves the visible range for the configured timespan mode.
 *
 * `energyRange` carries the range published by the energy date picker; it is
 * `undefined` while no picker has been found yet.
 */
export const resolveTimespan = (
  timespan: TimespanConfig,
  energyRange?: TimeRange
): TimeRange | undefined => {
  switch (timespan.mode) {
    case "energy":
      return energyRange;
    case "relative":
      return isCalendarPeriod(timespan.period)
        ? calendarRange(
            timespan.period,
            new Date(),
            timespan.offset ?? 0,
            normalizeCount(timespan.count)
          )
        : rollingRange(
            timespan.period,
            roundedNow(timespan.period),
            timespan.offset ?? 0
          );
    case "fixed":
      return resolveFixedPeriod(timespan.start, timespan.end);
    default:
      return undefined;
  }
};

export const isRollingTimespan = (timespan: TimespanConfig): boolean =>
  timespan.mode === "relative" && timespan.period.startsWith("last_");
