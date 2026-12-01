# decision

A choice made and the reasoning behind it — the path taken over the alternatives.

## Counter targets are an optional field inside the version-1 board format, not a version bump

What: The per-counter `target` on the /counters board is an optional field of `BoardCounter`, stored under the same `counter-board` key with `version: 1`; `sanitizeBoard` keeps a counter whose target is invalid and only drops the target. · Why: boards saved before targets existed must load unchanged, and an optional field keeps old and new data readable by the same parser without a migration. · Where: src/lib/counterBoard.ts (`sanitizeBoard`, `isValidTarget`). · Learned: the "reached its target" announcement fires only on a change that moves a counter that already had a target from below to at/above it (`crossedTarget`); loading a reached board or setting a first target that is already met does not announce.

## Delete uses an inline confirmation step on the card, not window.confirm

What: Delete uses an inline confirmation step on the card, not window.confirm · Why: work order forbids browser dialogs; also easier to test <!-- id: 2026-12-01T14:23:01.355Z-8 -->

## Board summary on ties shows the earliest-created counter as highest; empty board shows to…

What: Board summary on ties shows the earliest-created counter as highest; empty board shows total 0 and highest '—'; inc/dec buttons display the step (e.g. −5/+5) · Why: — <!-- id: 2026-12-01T14:23:01.355Z-9 -->

## The counter board persists to localStorage under its own key `counter-board` (payload `{v…

What: The counter board persists to localStorage under its own key `counter-board` (payload `{version:1, counters:[{id,name,value,step}]}`), separate from the theme key · Why: work order requires a separate key; versioned payload allows future migration · Where: src/lib/counterBoard.ts <!-- id: 2026-12-01T14:23:35.279Z-0 -->

## Board UI choices: increment/decrement buttons show the step (−5/+5); ties for highest cou…

What: Board UI choices: increment/decrement buttons show the step (−5/+5); ties for highest counter pick the earliest created; empty-board summary shows total 0 and highest '—' · Why: — · Where: src/components/CounterCard.tsx, src/lib/counterBoard.ts <!-- id: 2026-12-01T14:23:35.279Z-9 -->
