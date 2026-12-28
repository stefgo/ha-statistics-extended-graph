<!--
The hand-written part of the next release: what is new, why it matters, and
what an upgrade needs. It is placed above the list of commits in the GitHub
release and in CHANGELOG.md.

Write below this comment. Use "###" for headings -- "##" is the level of the
version itself. A release with nothing written here is refused. A beta from
dev keeps the text; the stable release from main empties this file again.

Nothing inside an HTML comment is published.
-->

### Constant lines no longer remove a day

With `last_7_days` or `last_30_days` by day, a line made of constants took one day out of every other
line from about noon on. With browser and server in different time zones the other lines vanished
altogether. A series with a `time_offset` in hours could do the same around a clock change.

### A newly selected range appears at once

When a request or the live stream failed around the moment another range was selected, the retry
took the place of the new range, which then showed up after more than a minute.

### Dates without a time are whole days

In `mode: fixed`, `start: "2026-11-01"` with `end: "2026-11-30"` now covers all of November in your
time zone. Such a date was read as midnight UTC, so in Central Europe the range began at 1 or 2
o'clock and ended at that hour of its last day.

**Check your configuration** if you wrote the day *after* the range as `end` without a time: that day
is now included. `"2026-12-01T00:00:00"` still excludes it. Put dates in quotes, the YAML editor of
Home Assistant otherwise converts them to UTC.

### Clock changes

In the hour that comes twice in autumn, `hour` and the windows up to now showed the first of the two.
Where the clock changes at midnight, as in Chile or Egypt, the day of the change ran until 0:59 of
the next one.
