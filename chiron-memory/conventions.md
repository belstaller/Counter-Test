# convention

A rule the codebase follows — naming, patterns, and where things live.

## Board state is read from localStorage only after mount (useEffect) and writes are suppres…

What: Board state is read from localStorage only after mount (useEffect) and writes are suppressed until that read has happened · Why: keeps server/client first render identical (no hydration warnings) and prevents overwriting stored data with the initial empty board · Where: src/app/counters/page.tsx · Learned: same post-mount pattern as ThemeContext <!-- id: 2026-12-01T14:23:01.355Z-3 -->

## Tests for new home-page behaviour were put in a new file (src/app/__tests__/page.nav.test…

What: Tests for new home-page behaviour were put in a new file (src/app/__tests__/page.nav.test.tsx) rather than editing the existing home page test · Why: avoid merge conflicts with the parallel ×2 (Double) button work-order branch <!-- id: 2026-12-01T14:23:01.355Z-6 -->

## Board controls use accessible names that include the counter's name (e.g

What: Board controls use accessible names that include the counter's name (e.g. 'Increment Coffee', 'Delete Tea', 'Rename Coffee'), and values are role=status with name '<name> value' for polite announcements · Why: — · Where: CounterCard.tsx; tests query these names <!-- id: 2026-12-01T14:23:01.355Z-7 -->

## Corrupt or malformed stored board data never crashes: it falls back to an empty board or…

What: Corrupt or malformed stored board data never crashes: it falls back to an empty board or drops only invalid entries, caps at 20 counters, and storage write failures are swallowed so the board still works unsaved · Why: — · Where: src/lib/counterBoard.ts <!-- id: 2026-12-01T14:23:35.279Z-3 -->

## Board rules: names trimmed, 1–40 chars, case-insensitive unique (a counter's own name doe…

What: Board rules: names trimmed, 1–40 chars, case-insensitive unique (a counter's own name doesn't count as duplicate on rename), max 20 counters, steps limited to 1/5/10 · Why: — · Where: src/lib/counterBoard.ts <!-- id: 2026-12-01T14:23:35.279Z-4 -->

## Every control on counter cards has an accessible name including the counter's name (e.g

What: Every control on counter cards has an accessible name including the counter's name (e.g. 'Increment Coffee'), values are role=status/polite, and delete uses an inline confirmation instead of browser dialogs · Why: — · Where: src/components/CounterCard.tsx <!-- id: 2026-12-01T14:23:35.279Z-5 -->

## Component styles use CSS modules alongside components (CounterCard.module.css, counters.m…

What: Component styles use CSS modules alongside components (CounterCard.module.css, counters.module.css) built on globals.css custom properties and the same pink gradient card look as the home counter; tests are colocated in __tests__ folders · Why: — · Where: src/components, src/app/counters <!-- id: 2026-12-01T14:23:35.279Z-7 -->
