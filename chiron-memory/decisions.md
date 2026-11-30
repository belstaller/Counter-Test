# decision

A choice made and the reasoning behind it — the path taken over the alternatives.

## The new /landing page (src/app/landing/page.tsx) was built as a plain server component wi…

What: The new /landing page (src/app/landing/page.tsx) was built as a plain server component with no local state and no API calls, only embedding the client ThemeToggle component for dark-mode support. · Why: the work-order required the page to be fully static aside from the theme toggle, so a server component avoids unnecessary client-side JS. · Where: src/app/landing/page.tsx. <!-- id: bf91e327-b029-4d8f-8480-5cb8d45f67ea-4 -->

## For this project's Chiron work orders, verification steps (npm install, type-check, lint,…

What: For this project's Chiron work orders, verification steps (npm install, type-check, lint, tests) are skipped unless the user explicitly asks for them — delivering the requested code change is treated as the completion criterion. · Why: user explicitly rejected running npm install and said 'I dont care about the test, are the changes done?' when asked to verify. <!-- id: bf91e327-b029-4d8f-8480-5cb8d45f67ea-7 -->

## Counter targets are an optional field inside the version-1 board format, not a version bump

What: The per-counter `target` on the /counters board is an optional field of `BoardCounter`, stored under the same `counter-board` key with `version: 1`; `sanitizeBoard` keeps a counter whose target is invalid and only drops the target. · Why: boards saved before targets existed must load unchanged, and an optional field keeps old and new data readable by the same parser without a migration. · Where: src/lib/counterBoard.ts (`sanitizeBoard`, `isValidTarget`). · Learned: the "reached its target" announcement fires only on a change that moves a counter that already had a target from below to at/above it (`crossedTarget`); loading a reached board or setting a first target that is already met does not announce.
