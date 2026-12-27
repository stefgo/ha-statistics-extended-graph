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

### Dependency updates

- `custom-card-helpers` 2.0.0 → 2.2.1
- `home-assistant-js-websocket` 9.8.1 → 9.11.0
