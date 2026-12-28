import type { ChartDataPoint, SeriesOption } from "../types/echarts";

export type Tuple = [number, number | null];

export const toTuple = (point: ChartDataPoint): Tuple | undefined => {
  const raw = Array.isArray(point) ? point : point?.value;
  if (!Array.isArray(raw) || typeof raw[0] !== "number") {
    return undefined;
  }
  const value = typeof raw[1] === "number" ? raw[1] : null;
  return [raw[0], value];
};

const asTuples = (data: ChartDataPoint[] | undefined): Tuple[] | undefined => {
  if (!Array.isArray(data)) {
    return undefined;
  }
  const tuples: Tuple[] = [];
  for (const point of data) {
    if (!Array.isArray(point) || typeof point[0] !== "number") {
      return undefined;
    }
    tuples.push(point as Tuple);
  }
  return tuples;
};

/**
 * Projects every line series onto the bucket grid of the visible range.
 *
 * Buckets without a sample become explicit `null` values, so ECharts draws a
 * gap instead of connecting across missing data. A constant has the same value
 * at every bucket, wherever the recorder cuts them.
 */
export const normalizeLineSeries = (
  series: SeriesOption[],
  buckets: number[],
  isConstant: (serie: SeriesOption) => boolean = () => false
): void => {
  if (!buckets.length) {
    return;
  }

  series.forEach((serie) => {
    if (serie.type !== "line" || !Array.isArray(serie.data)) {
      return;
    }

    if (isConstant(serie)) {
      const value = serie.data.map(toTuple).find((tuple) => tuple)?.[1] ?? null;
      serie.data = buckets.map((bucket) => [bucket, value]);
      return;
    }

    const byTimestamp = new Map<number, number | null>();
    serie.data.forEach((point) => {
      const tuple = toTuple(point);
      if (tuple) {
        byTimestamp.set(tuple[0], tuple[1]);
      }
    });

    serie.data = buckets.map((bucket) => [bucket, byTimestamp.get(bucket) ?? null]);
  });
};

/**
 * Holds the last known value until `limit`, or until the point that ends it: a
 * state that became unavailable, or a bucket without a sample. Those stay gaps.
 */
export const holdLastValue = (data: Tuple[], limit: number): void => {
  let index = data.length - 1;
  while (index >= 0 && (data[index][0] > limit || data[index][1] === null)) {
    index -= 1;
  }
  if (index < 0) {
    return;
  }
  const [since, value] = data[index];
  const next = data[index + 1];
  if (next && next[1] !== null) {
    return; // the line goes on to a later sample by itself
  }
  const until = next ? Math.min(limit, next[0]) : limit;
  if (until > since) {
    data.splice(index + 1, 0, [until, value]);
  }
};

export interface LineExtensionContext {
  /** End of the visible range, `null` for open-ended ranges. */
  displayEnd: number | null;
  compareDisplayEnd: number | null;
  extendMain: boolean;
  chartTypeOf: (seriesId: string | undefined) => string | undefined;
  isCompare: (seriesId: string | undefined) => boolean;
}

export const extendLineSeries = (
  series: SeriesOption[],
  context: LineExtensionContext
): void => {
  const now = Date.now();

  series.forEach((serie) => {
    if (serie.type !== "line" || !serie.data?.length) {
      return;
    }
    const tuples = asTuples(serie.data);
    if (!tuples) {
      return;
    }

    const seriesId = typeof serie.id === "string" ? serie.id : undefined;
    const isCompare = context.isCompare(seriesId);
    const chartType = context.chartTypeOf(seriesId);

    const end = (isCompare ? context.compareDisplayEnd : context.displayEnd) ?? now;

    if (chartType === "step") {
      // The compared period is over, so its values reach the end of the axis.
      holdLastValue(tuples, isCompare ? end : Math.min(end, now));
    } else if (!isCompare && context.extendMain && end > now) {
      holdLastValue(tuples, now);
    } else {
      return;
    }
    serie.data = tuples;
  });
};

/** Snapshot with all values set to zero, used as the animation start frame. */
export const createZeroSnapshot = (series: SeriesOption[]): SeriesOption[] => {
  const clone: SeriesOption[] =
    typeof structuredClone === "function"
      ? structuredClone(series)
      : JSON.parse(JSON.stringify(series));

  clone.forEach((serie) => {
    if (!Array.isArray(serie.data)) {
      return;
    }
    serie.data = serie.data.map((point) => {
      if (Array.isArray(point)) {
        return [point[0], point[1] === null ? null : 0];
      }
      if (point && Array.isArray(point.value)) {
        return {
          ...point,
          value: [point.value[0], point.value[1] === null ? null : 0],
        };
      }
      return point;
    });
  });

  return clone;
};
