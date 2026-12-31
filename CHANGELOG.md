# Changelog

## Unreleased

### Changed

- **Build toolchain modernized** (development only; no API change). TypeScript 5.9, jest 30 + ts-jest, and rollup in
  place of webpack 4: `npm run build` works on current Node without `NODE_OPTIONS=--openssl-legacy-provider`.
  `dist/dayspan.js` is still one minified ES5 UMD bundle (global `ds`, AMD module `ds`, iteratez bundled in), and
  `dist/dayspan.js.map` is now a real source map. The typings declare getters as `get x(): T` (TypeScript 3.6+
  syntax) where they used to say `readonly x: T`. tslint, commitizen, standard-version and the other unused tools
  are gone, and so is the `docs` script.

## 1.3.1

### Fixed

- **Adding months, quarters or years at the end of a month** (#61). `day.add('month' | 'quarter' | 'year', n)`
  clamps to the last day of the target month, but measured that month in 1970 instead of the target year: a leap-year
  February clamped to the 28th (Jan 31 2024 + 1 month gave Feb 28), and some adds landed in March (Mar 31 1995 -
  25 months gave Mar 1 1993). Now Feb 29 2024 and Feb 28 1993.

### Changed

- Development dependencies updated with their security fixes (the published package still depends only on
  `iteratez`).

## 1.3.0

### Added

- **Instants in a time zone (`TimeZone`).** A schedule's days and times are a wall clock; `TimeZone` says which
  instant that wall clock reads in an IANA zone, across daylight saving, whatever zone the computer is in (it uses
  the engine's `Intl`; no zone data is shipped). Shared by Oryoli's reminders and the harness schedule system.
  - `TimeZone.instant(day, minute, zone)`: the UNIX time (ms) a local `YYYY-MM-DD` and minute of that day happen.
    A time that doesn't happen (02:30 when clocks go forward at 02:00) is that many minutes past the jump (03:30); a
    time that happens twice (01:30 when clocks go back at 02:00) is the first.
  - `TimeZone.local(at, zone)`: the local `{ day, minute }` at an instant.
  - `TimeZone.offset(at, zone)`: minutes ahead of UTC (New York in winter: `-300`).
  - `TimeZone.localString(at, zone)`: `2026-11-30T09:00:00-05:00`.
  - `TimeZone.wall(at, zone)`: the wall clock read as UTC (ms).
  - `TimeZone.isValid(zone)`: a named IANA zone the engine knows (`America/New_York`, `UTC`); offsets such as
    `+05:00` and made-up names are not. The others throw a `RangeError` for an unknown zone.

  Both of the rule's cases hold east of Greenwich too (London, Berlin, Sydney, Lord Howe's half-hour jump,
  Chatham): the code Oryoli copied matched it only where offsets are negative (the Americas), and east of
  Greenwich took the hour before a spring-forward gap (00:30 for London's 01:30) and the second of a repeated time.

## 1.2.0

Fixes and additions found while building a family calendar on dayspan. Everything from 1.1 keeps working; the
behaviour changes below are bug fixes.

### Added

- **Every N days, weeks or months, counted from the start.** New schedule properties `daysSinceEpoch`,
  `weeksSinceEpoch` and `monthsSinceEpoch` (and the same properties on `Day`). An `{ every, offset }` value on them
  counts from the schedule's `start` (when it has one), so `{ start, weeksSinceEpoch: { every: 2 }, dayOfWeek: [2] }`
  is every other Tuesday from the start, across years, and `{ start, daysSinceEpoch: { every: 3 } }` is every three
  days across months and New Year. `offset` moves the first one later by that many units. Lists and single values
  are absolute counts. (`week`, `weekOfYear`, `month` and `dayOfYear` with `{ every }` still restart every year, as
  before.)
- **Patterns:** `lastWeekdayOfMonth` ("Monthly on the last Friday": `lastWeekspanOfMonth: [0]` + the day of the week;
  the existing `lastWeekday` is yearly) and `everyOtherWeek` ("Every other week on Friday"). `Pattern.apply` now sets
  `{ every }` rules, and an `{ every }` rule without an `offset` matches any offset.
- **`en-plain` locale** (`enPlain`): plain words for people, not programmers. "Every month on the 2nd Tuesday",
  "Every year on November 10", and `describe()` reads "From November 1, 2026, happens on Tuesday in the 2nd week of
  the month at 6:00 pm, for 90 minutes". `Locales.set('en-plain')` or `day.setLocale('en-plain')`.
- **Locale hooks (optional, English when missing):** `patternLastWeekdayOfMonth`, `patternEveryOtherWeek`,
  `scheduleTimeFormat` (how `describe` writes times), `ruleDaysSinceEpoch`, `ruleWeeksSinceEpoch`,
  `ruleMonthsSinceEpoch`. Existing custom locales need no change.
- **`Frequency.d.ts` is shipped.** The typings lacked it (`index.d.ts` exported `./Frequency`, so `FrequencyValue`
  was untyped). `npm run typings` (part of `npm run build`) writes every declaration with `tsc`.

### Fixed

- **Date-only strings are local days.** `Day.parse('2026-11-12')` (and `start: '2026-11-12'` in a schedule) was
  UTC midnight, which is November 11th west of Greenwich. A `YYYY-MM-DD` string is now that day at local midnight.
  Strings with a time are parsed as before.
- **Moved and included days keep their own time in timed schedules.** A `Day` with a time in `include`, `exclude`,
  `cancel` or `meta` of a timed schedule became a whole-day identifier, so an included 7:30 pm showed at the
  schedule's own time. It now names that time. A `Day` at midnight still names the whole day.
- **A moved or extra occurrence at another time of a day on the schedule shows.** Moving Tuesday 6:00 pm to 7:30 pm
  the same Tuesday (or adding a 10:00 am that Tuesday) listed nothing for it: only the schedule's own times were
  looked at on days that match the schedule.
- **`describe()` leaves out undone changes.** Exclusions, inclusions and cancellations set back to `false` (an undo,
  or what `moveInstance` leaves behind) were listed as if they still applied.
- **`maxOccurrences` counts the start day once.** When the start day was itself an occurrence, the schedule ended
  one occurrence late.
- **A schedule no longer changes the input it was made from.** `on` used to write `start`, `end`, `year`, `month`
  and `dayOfMonth` into the caller's object.

### Building

webpack 4 needs the legacy OpenSSL provider on Node 17 and later:
`NODE_OPTIONS=--openssl-legacy-provider npm run build`.
