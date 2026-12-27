import type { SeriesConfig } from "../config/types";
import type { OnceLogger } from "../core/logger";
import type { StatisticsMetaDataMap } from "../data/statistics";

/**
 * Hints at values of different units that are added up as they are.
 *
 * The recorder answers every statistic in the unit of its entity, so Wh and kWh
 * end up in one stack or calculation. They are not converted here: existing
 * configurations even it out with `multiply`, and converting on top would be
 * wrong by the same factor. A `multiply` therefore also silences the hint.
 */
export const warnAboutMixedUnits = (
  series: SeriesConfig[],
  metadata: StatisticsMetaDataMap,
  logger: OnceLogger
): void => {
  const check = (label: string, ids: (string | undefined)[]) => {
    const byClass = new Map<string, Set<string>>();
    ids.forEach((id) => {
      const entry = id ? metadata[id.trim()] : undefined;
      const unit = entry?.display_unit_of_measurement ?? entry?.statistics_unit_of_measurement;
      if (entry?.unit_class && unit) {
        byClass.set(entry.unit_class, (byClass.get(entry.unit_class) ?? new Set()).add(unit));
      }
    });
    byClass.forEach((units) => {
      if (units.size > 1) {
        logger.warnOnce(
          `mixed-units-${label}`,
          `${label} mixes ${[...units].join(" and ")} without converting them. Use "multiply" to bring them to one unit.`
        );
      }
    });
  };

  const stacks = new Map<string, SeriesConfig[]>();
  series.forEach((entry, index) => {
    const terms = entry.calculation?.terms;
    if (terms) {
      const converts = terms.some(
        (term) =>
          term.multiply !== undefined ||
          (!term.statistic_id && (term.operation === "multiply" || term.operation === "divide"))
      );
      if (!converts) {
        check(`Calculation "${entry.name ?? index}"`, terms.map((term) => term.statistic_id));
      }
    } else if (entry.stack) {
      const key = `${entry.y_axis ?? "left"}:${entry.stack}`;
      stacks.set(key, [...(stacks.get(key) ?? []), entry]);
    }
  });
  stacks.forEach((entries) => {
    if (entries.every((entry) => entry.multiply === undefined)) {
      check(`Stack "${entries[0].stack}"`, entries.map((entry) => entry.statistic_id));
    }
  });
};
