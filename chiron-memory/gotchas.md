# gotcha

A non-obvious pitfall or trap, learned the hard way.

## When screenshotting dark mode, wait ~800ms after toggling theme

What: When screenshotting dark mode, wait ~800ms after toggling theme · Why: backgrounds animate over 0.35s so an immediate screenshot looks like a mid-transition, illegible state <!-- id: 2026-12-01T14:23:01.355Z-10 -->

## Running Playwright MCP against the dev server creates an untracked .playwright-mcp/ folde…

What: Running Playwright MCP against the dev server creates an untracked .playwright-mcp/ folder in the repo that is not gitignored; remove it after browser checks · Why: — <!-- id: 2026-12-01T14:23:01.355Z-11 -->

## Invalid stored data must never crash the page: fall back to an empty board or drop only i…

What: Invalid stored data must never crash the page: fall back to an empty board or drop only invalid entries (max 20 kept), and tolerate localStorage write failures by continuing to work unsaved · Why: — · Where: src/lib/counterBoard.ts <!-- id: 2026-12-01T14:23:01.355Z-4 -->

## `npm run lint` fails on main with `'setup' is defined but never used` in src/app/__tests_…

What: `npm run lint` fails on main with `'setup' is defined but never used` in src/app/__tests__/page.test.tsx:20, a pre-existing error unrelated to the board feature · Why: — · Learned: don't treat it as a regression; fixing requires editing the home-page test file, which was kept off-limits to avoid conflicts with the ×2 button branch <!-- id: 2026-12-01T14:23:01.355Z-5 -->

## The /counters page loads from localStorage only after mount and never saves before that l…

What: The /counters page loads from localStorage only after mount and never saves before that load has happened · Why: otherwise the initial empty state would overwrite the stored board and avoid hydration mismatches; same pattern as the theme code · Where: src/app/counters/page.tsx · Learned: guard saving with a 'loaded' flag <!-- id: 2026-12-01T14:23:35.279Z-2 -->

## `npm run lint` fails on main due to an unused 'setup' in src/app/__tests__/page.test.tsx:…

What: `npm run lint` fails on main due to an unused 'setup' in src/app/__tests__/page.test.tsx:20, a pre-existing error; fixing it was avoided because the work order keeps the home-page test file off-limits to prevent conflicts with the ×2 branch · Why: — · Learned: don't treat this lint failure as caused by new work; the home link test went into a separate src/app/__tests__/page.nav.test.tsx <!-- id: 2026-12-01T14:23:35.279Z-6 -->

## Theme switching animates backgrounds over ~0.35s, so screenshots right after toggling sho…

What: Theme switching animates backgrounds over ~0.35s, so screenshots right after toggling show mid-transition colors · Why: — · Learned: wait ~800ms before capturing dark/light screenshots <!-- id: 2026-12-01T14:23:35.279Z-8 -->
