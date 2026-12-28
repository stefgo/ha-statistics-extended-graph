# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

An entry is put together by the release workflow: the text written by hand in
`.release/next.md`, followed by the list of commits. Installation instructions
are added to the release page and do not belong in an entry. The entries up to
0.6.3 were written by hand as a whole.

## [0.7.3](https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.7.2...v0.7.3) (2026-12-28)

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

### Bug Fixes

* Keep every day and show a new range at once ([f76ef7f](https://github.com/stefgo/ha-statistics-extended-graph/commit/f76ef7ff0f6aa11f60405b4e1c091bd75b739a4c))
* Read dates without a time as whole local days ([179bfcf](https://github.com/stefgo/ha-statistics-extended-graph/commit/179bfcf68030ea19f1a6c9736fc9639091d5ae0b))

## [0.7.2](https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.7.1...v0.7.2) (2026-12-27)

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

### Bug Fixes

* **deps:** update dependency home-assistant-js-websocket to v9.11.0 ([#37](https://github.com/stefgo/ha-statistics-extended-graph/issues/37)) ([2d090b6](https://github.com/stefgo/ha-statistics-extended-graph/commit/2d090b6f7dea13b415fe4ed8a4d13abaa1a3d258))
* **deps:** update runtime dependencies ([#30](https://github.com/stefgo/ha-statistics-extended-graph/issues/30)) ([8df11e2](https://github.com/stefgo/ha-statistics-extended-graph/commit/8df11e234248ff33c0aeb11e08dc044828a74121))
* Do not count old amounts again in calculations ([4b2e131](https://github.com/stefgo/ha-statistics-extended-graph/commit/4b2e131db41c659ae19d634e6990cf228f78848f))
* Draw long ranges up to their end ([309a29a](https://github.com/stefgo/ha-statistics-extended-graph/commit/309a29ad257b36803a9668bf0307cd27750df7b2))
* End last month on its last day ([031cce9](https://github.com/stefgo/ha-statistics-extended-graph/commit/031cce95ba0a8174ef31307b1d9a59b22b314806))
* Keep running ranges current and lines complete ([6930083](https://github.com/stefgo/ha-statistics-extended-graph/commit/69300833cff413ab5a3a124c0cc9485d7edff672))
* Share the date picker key with ha-legend-table ([1b63b81](https://github.com/stefgo/ha-statistics-extended-graph/commit/1b63b811d7da4ded3ec5f7b6a20ddb027b28f6b8))

## [0.7.1](https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.7.0...v0.7.1) (2026-11-07)

### Removed

- **`constant_per` is gone again.** A calculation constant is no longer scaled
  by the length of a bucket; it is drawn as the plain value, as before 0.7.0.

### Upgrade

If a series uses `constant_per`, remove the line. The option is ignored, so the
constant is drawn unscaled: a line at 36.5 instead of 36.5 per day.

### Reverts

* Remove constant_per (scaling constants by bucket length) ([67ec5f2](https://github.com/stefgo/ha-statistics-extended-graph/commit/67ec5f284911d70a9d78dfcd37682d5104c1afad))

## [0.7.0](https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.6.5...v0.7.0) (2026-11-06)

### New

- **Constants as a rate per bucket.** A calculation term can now give its
  constant as a rate per hour, day or week with `constant_per`. The constant is
  multiplied by the length of every bucket, so one target line fits hourly,
  daily and monthly bars alike: 36.5 per day becomes 1.52 per hour, 1 095 in
  June and 1 131.5 in July. Days with a daylight saving change count as one
  day. See "Rate per bucket" in the README.

  ```yaml
  - name: Target
    chart_type: step
    calculation:
      terms:
        - constant: 36.5
          constant_per: day
  ```

### Upgrade

Nothing to do. Existing configurations draw as before; `constant_per` is
optional. It needs aggregated statistics: with `raw` the constant is not scaled
and a warning is logged.

Also in this release: Renovate replaces Dependabot, and the dependencies were
brought up to date.

### Features

* **calculation:** Scale constants by bucket length (constant_per) ([5d2d714](https://github.com/stefgo/ha-statistics-extended-graph/commit/5d2d7140392be6b6ad82e6ece782ca2cb0639b42))

## [0.6.5](https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.6.4...v0.6.5) (2026-10-19)

### Fixes

- Charts now appear reliably on the first load, also on dashboards without a
  built-in history or statistics graph and right after the mobile app starts.
  Before, a chart could stay empty until the page was reloaded, sometimes
  several times.

### Bug Fixes

* load ha-chart-base before the chart is drawn ([e81f150](https://github.com/stefgo/ha-statistics-extended-graph/commit/e81f15016f7239b762a1848051615dd621efb26a))

## [0.6.4](https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.6.3...v0.6.4) (2026-10-10)

No change to the card itself.

Releases are now produced by the release workflow all stefgo projects share. A version can
be tried as a beta before it is released, and every release is described here by hand, above
the list of commits.

## [0.6.3] — 2026-08-29

A maintenance release. The card renders exactly as in 0.6.2 — nothing under
`src/` changed. What changed is the ground it stands on: the runtime
dependencies moved to their current majors, the repository gained the checks
and the release machinery the other ha-custom projects already have.

### Added

- **Tests.** A vitest scaffold (`npm test`) with the first suite over
  `config/validate.ts` — the module every keystroke in the Lovelace editor runs
  through, and the one place that deliberately throws for a missing series list
  and only warns for everything else. That contract is now pinned by tests.
- **ESLint** over the TypeScript sources (`npm run lint`, `npm run lint:fix`).
  Syntactic only — types stay `npm run typecheck`'s job and no formatting rules
  are enforced, so it adds a check without rewriting working code.
- **`validate.yml` runs on every push and pull request**, not only on a tag: the
  HACS check, lint, typecheck, tests and the build. The bundle is not committed,
  so a broken rollup config used to surface no earlier than the release itself.
  A weekly run catches HACS changing its rules with nothing committed here.
- **dependabot** for GitHub actions and npm, with the rollup packages grouped
  into one pull request.
- **A weekly TypeScript 7 probe.** `@rollup/plugin-typescript` cannot build with
  the native port (it reads `ts.ModuleKind` at module scope), so dependabot holds
  typescript at 7.x. The probe stays silent while that is still true and opens an
  issue on the day the build goes green — deliberately quiet, so it is still read
  after the third week.
- **`CLAUDE.md`**, in the structure every ha-custom project uses.

### Changed

- **lit 2 → 3, date-fns 2 → 4, home-assistant-js-websocket 8 → 9**, plus rollup
  and eslint to their current majors. No source change was needed for any of
  them; the card's own API and its YAML are untouched. The bundle is rebuilt
  from these, so this release is worth installing even though nothing visible
  moved.
- **The release notes come from `.github/scripts/release_notes.py`**, the same
  script in all four ha-custom repositories, replacing `scripts/release-notes.mjs`.
  Same rule as before: a tag whose CHANGELOG section is missing stops the release
  instead of publishing one that says nothing. The release now also checks the tag
  against `package.json` and runs the tests before it builds.
- **`builddeploy.sh` and `.env.example` use the shared `HA_*` variable names**
  (`HA_HOST` / `HA_SSH_PORT` / `HA_CONFIG` / `HA_TARGET`) instead of the `SEG_*`
  ones. **An existing local `.env` needs its variable names updated once**; the
  build flags `SEG_MINIFY` and `SEG_BUILD_COUNTER` keep their names.
- **`hacs.json` names the minimum Home Assistant version** (2025.2.0), so HACS
  can refuse the install instead of the card failing on the dashboard.
- The CI images moved to Node 22 and the pinned actions to their current majors.

### Fixed

- **The HACS check failed on this repository alone**: GitHub reported the license
  as `NOASSERTION`, because `LICENSE.md` carried an attribution paragraph after
  the MIT text and a non-standard title — enough for licensee not to recognise
  it. The file is now `LICENSE` with the unmodified MIT text, and the attribution
  sits in the README's credits, where it names the copyright holder as well.
- The README's license link pointed at the old `LICENSE.md` path, and its
  development section still told you to fill in `SEG_HOST`.
- Every CHANGELOG version carries a compare link to the previous tag.

## [0.6.2] — 2026-08-27

### Fixed

- `zoom`: the floor the window may not narrow past is no longer a constant, and no
  longer modelled either. It is measured on the drawn x axis: an axis that writes
  `n` labels across its width needs a window of `n` buckets before those labels
  can land on bucket boundaries, so the tick spacing the chart really produced is
  read back and turned into the floor. Configuration alone was not enough -
  `splitNumber` is only where ECharts starts, `<ha-chart-base>` adds defaults of
  its own, and the ladder of time steps contributes a rung below the one it picks.
- `zoom`: the floor no longer gives way to a window that is already narrower than
  it. It did, so that a floor turning coarser mid-gesture would not push the view
  back out - but a floor that yields to the window it limits yields again at every
  step, which let the zoom ratchet its way down past the data after all.

## [0.6.1] — 2026-08-26

### Fixed

- `zoom`: the window no longer narrows past the data behind it. It stops at about
  eight buckets of the finest interval the card can still reach - what the range
  is loaded at, or, with `zoom.refine`, what the detail layer could still fetch
  for that window. The interval currently on screen is deliberately not the limit: it
  follows the window down, so a day-wide window drawn at `hour` still zooms
  through to `5minute`. Only a recorder that answers coarser than it was asked,
  or not at all, lowers the floor. Below the last bucket the chart only stretched
  the same points and drew the straight line between two of them, which read as
  resolution that never existed. Eight buckets is also where the x axis stops
  labelling below the bucket length: it divides the window by the ticks it aims
  for, so a narrower window was scaled in steps that subdivide every bar -
  five-minute bars labelled every two minutes. A window that is already open is
  never pushed back out; it can be narrowed down to a single bucket at most.

## [0.6.0] — 2026-08-26

### Added

- `zoom`: zoom and pan the time axis with the mouse wheel, a drag or a slider below the
  chart (`type: inside | slider | both`). The zoom is a pure view of the loaded range and does
  not trigger any fetch; a drag that pans the chart no longer selects a period.
- `zoom.type: auto`: the slider shows itself only while a zoom window exists. It appears with
  the gesture that zooms in and leaves once the chart rests at the full range again, so an
  unzoomed card spends no room on a handle bar nobody is using.
- `zoom.refine`: load high resolution data for the zoom window, next to the coarse data of
  the full range. A window has no bucket budget to respect, so zooming into a year drills down
  through days and hours to five-minute data; leaving the loaded detail falls back to the coarse
  data instantly. Compare and `time_offset` series are loaded at the same resolution. When the
  recorder has already purged the finest interval for a window, the detail steps back to the
  next best one instead of all the way to the coarse data, and a chart that stays zoomed in
  keeps its detail up to date with every refresh. The interval follows the thresholds of the
  core energy cards, which know no weekly step: a year is refined once the window drops below
  about ten weeks, not before.
- `zoom.refine`: a spinner in the top right corner of the chart while the detail layer loads,
  so a zoom that is still fetching is told apart from one that is done. It appears only after
  150 ms and leaves the chart readable and interactive underneath.

### Fixed

- `zoom`: a theme switch no longer throws the zoom away. `<ha-chart-base>` rebuilds its chart
  when the theme flips, and the fresh instance opened on the full range while the loaded detail
  still belonged to the zoomed window. The window is now written into the option set of that one
  rebuild instead of being left to the merge that carries it through a refresh.

## [0.5.0] — 2026-08-24

### Changed

- **Breaking:** the selection event is now named `custom-graph-selection` (was
  `statistics-extended-graph-selection`). Listeners that used the old name have to be renamed —
  the payload (`start`, `end`, `startTime`, `endTime`) is unchanged.

## [0.0.6] — 2026-08-23

### Changed

- The bundle attached to a GitHub release is now **minified** (223 KB → 86 KB). Minification is
  release-only: `npm run build`, `npm run dev` and `builddeploy.sh` keep producing the readable
  bundle, so local debugging is unchanged.

## [0.0.5] — 2026-08-23

The first released version. Everything below was built before any release existed, so it is
gathered into this one entry rather than split into versions nobody could install.

### Added

- **Statistics chart card** (`custom:statistics-extended-graph`) built on the ECharts
  runtime Home Assistant already ships — no additional chart library is loaded — and configured entirely in
  YAML.
- **Time range from the energy date picker** (`energy-date-selection`), or set manually as a
  relative or fixed range, including the picker's compare toggle.
- **Any long-term statistic**, with a per-series statistic type (`change`, `sum`, `mean`, `min`,
  `max`, `state`), plus raw recorder history for short ranges with live streaming updates.
- **Calculated series** — add, subtract, multiply and divide several statistics into one computed
  signal — and a per-series time offset, e.g. to put this year next to last year.
- **Bar, line and step charts**, freely mixed and stackable, with optional area fills, gradient
  fills and fill-between-two-lines bands.
- **Two Y axes** with independent scaling, limits and units.
- **Per-theme colors** (light/dark) and access to the Home Assistant energy palette.
- **Aggregation overrides per picker range**, with an optional fallback interval, and an optional
  live estimate for the current hour built from 5-minute statistics.
- **Bucket selection**: a click selects one bucket, dims the rest and marks it with a dashed line;
  marker and dots are drawn as real series so they survive a redraw.
- Boolean-like states (`on/off`, `open/closed`, `true/false`) are mapped to 1/0.
- **Card version in the console**, reported as `<semver>` for a release and `<semver>+build.<n>`
  for a bundle built by `builddeploy.sh` — a reloaded dashboard still printing the old number is
  serving a cached bundle.
- **`builddeploy.sh`** builds the bundle and copies it to a Home Assistant instance configured
  through `.env` (template in `.env.example`).
- **Release workflow**: pushing a `vX.Y.Z` tag builds the bundle on GitHub and attaches
  `statistics-extended-graph.js` to the release, which is what HACS installs.

### Changed

- The build moved from Parcel to **Rollup**, which bakes the version into the bundle instead of
  generating a source file for it.
- The local build counter is **opt-in**: only `builddeploy.sh` asks for it
  (`SEG_BUILD_COUNTER=1`), so a plain `npm run build` and the release workflow report the
  bare semver.
- `dist/` is no longer committed. The bundle comes from the GitHub release, or from a local build.

### Fixed

- `zoom`: the slider and the detail layer no longer stay dead after a page reload. The card
  subscribes to the chart's zoom events in the capture phase of the gesture now:
  `<ha-chart-base>` builds its ECharts instance lazily, so on a freshly loaded page the last
  render regularly comes before the chart exists, and the wheel event that zooms is stopped by
  ECharts before it reaches a listener in the bubble phase. Until a click happened to hook the
  events up, a zoom moved the chart without showing the `auto` slider or loading any detail.
- A failed load no longer blanks the card, and the chart keeps standing while the next range
  loads instead of flashing empty.
- An aggregation that would have produced enough buckets to hang the browser is refused rather
  than attempted.
- The Home Assistant version is compared numerically, so `2025.10` no longer sorts below `2025.9`.
- Theme colors are read in the syntaxes a theme actually produces.
- The data controller's lifecycle is honest about start and teardown, and it is fed every `hass`
  update rather than only the ones that led to a render.
- The fetch queue keeps the delay it was given instead of collapsing it.

[0.6.3]: https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.6.2...v0.6.3
[0.6.2]: https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.0.6...v0.5.0
[0.0.6]: https://github.com/stefgo/ha-statistics-extended-graph/compare/v0.0.5...v0.0.6
[0.0.5]: https://github.com/stefgo/ha-statistics-extended-graph/releases/tag/v0.0.5
