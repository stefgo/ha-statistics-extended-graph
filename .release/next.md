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
