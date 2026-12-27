<!--
The hand-written part of the next release: what is new, why it matters, and
what an upgrade needs. It is placed above the list of commits in the GitHub
release and in CHANGELOG.md.

Write below this comment. Use "###" for headings -- "##" is the level of the
version itself. A release with nothing written here is refused. A beta from
dev keeps the text; the stable release from main empties this file again.

Nothing inside an HTML comment is published.
-->

### Last month ends on its last day

`period: month` with an `offset` took its end from the length of the current month. In February,
last month stopped at January 28; in April, June, September and November its 31st was missing. An
`end` at midnight in `mode: fixed` no longer shows the day that begins there.

The rules for time ranges are now the same code as in Legend Table Cards, so a legend and the graph
inside it agree.

### Long ranges are drawn to their end

From three days on, the time axis stopped at the start of the last day, and beyond 35 days at the
first of the last month, whatever had been loaded. Two months shown as days lacked 30 of 61 days, a
week shown as hours its last day. The axis now follows the loaded interval.

### Calculated series handle missing data

When a sensor had no value for an hour, a calculation counted its last amount again in every hour
of the gap. If it was the first term, those hours disappeared from the chart. A missing amount
(`change`) now counts as 0, and `sum` and `state` keep their last reading.

`mean`, `min` and `max` leave a gap instead of repeating an old value. A calculation of power values
therefore has no points while one of its sensors is unavailable.

### Running ranges stay up to date

A month shown as days, or a year as months, kept the state from when it was opened. Every range that
has not ended is now reloaded each hour, including `mode: fixed` without an `end`.

### Lines from raw history reach the present

They stopped at the last change of state, so a door closed since the morning had no line for the
rest of the day. They now go on until now, or until the entity became unavailable. Step charts of
aggregated values are drawn to the end of their last interval.

### More fixes

- Lines by day, week or month no longer disappear when browser and server are in different time zones.
- A series with `time_offset` stays on screen when its request fails, and is retried within seconds.
- A late answer for the current hour no longer replaces the data of a range selected since. With
  `stat_type: sum` that hour was about twelve times too high.
- Raw history of a past day no longer loads everything up to today, and a failing live stream is
  retried once a minute instead of twice a second.
- The browser console names stacks and calculations that mix units such as Wh and kWh. Values are
  still not converted; use `multiply`.

### `collection_key` with or without `energy_`

A `collection_key` that lacks the prefix `energy_` is now found as well, by the same rule as in
Legend Table Cards.

### Dependency updates

- `custom-card-helpers` 2.0.0 → 2.2.1
- `home-assistant-js-websocket` 9.8.1 → 9.11.0
