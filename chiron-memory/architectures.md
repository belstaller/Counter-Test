# architecture

How the system is put together — layers, boundaries, and how data flows.

## Counter board domain logic (name validation, localStorage read/write, malformed-data sani…

What: Counter board domain logic (name validation, localStorage read/write, malformed-data sanitising, summary computation) lives in a UI-free module so it can be unit-tested without rendering · Why: — · Where: src/lib/counterBoard.ts, tests in src/lib/__tests__/counterBoard.test.ts <!-- id: 2026-12-01T14:23:01.355Z-0 -->

## The multi-counter board is a client page at /counters, with a reusable per-counter card c…

What: The multi-counter board is a client page at /counters, with a reusable per-counter card component and its own CSS modules · Why: — · Where: src/app/counters/page.tsx, counters.module.css, src/components/CounterCard.tsx + CounterCard.module.css <!-- id: 2026-12-01T14:23:01.355Z-1 -->

## Board storage read/write, name validation and summary computation live in a UI-free modul…

What: Board storage read/write, name validation and summary computation live in a UI-free module so they can be tested without rendering · Why: work order requirement; keeps logic testable · Where: src/lib/counterBoard.ts, tested in src/lib/__tests__/counterBoard.test.ts <!-- id: 2026-12-01T14:23:35.279Z-1 -->
