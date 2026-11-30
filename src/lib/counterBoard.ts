/**
 * Counter board domain logic: types, name validation and localStorage
 * persistence. Kept free of React so it can be unit-tested without rendering.
 */

export const BOARD_STORAGE_KEY = 'counter-board';
export const MAX_COUNTERS = 20;
export const MAX_NAME_LENGTH = 40;
export const STEP_OPTIONS = [1, 5, 10] as const;
export const MIN_TARGET = 1;
export const MAX_TARGET = 1_000_000;

export type Step = (typeof STEP_OPTIONS)[number];

export interface BoardCounter {
  id: string;
  name: string;
  value: number;
  step: Step;
  /** Optional goal: a whole number from MIN_TARGET to MAX_TARGET. */
  target?: number;
}

interface StoredBoard {
  version: 1;
  counters: BoardCounter[];
}

export function isStep(value: unknown): value is Step {
  return STEP_OPTIONS.includes(value as Step);
}

export function createCounterId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Validate a counter name against the board rules. Returns an error message,
 * or null when the (trimmed) name is acceptable. `ignoreId` excludes a
 * counter from the duplicate check (its own name when renaming).
 */
export function validateName(
  rawName: string,
  counters: readonly BoardCounter[],
  ignoreId?: string
): string | null {
  const name = rawName.trim();
  if (name.length === 0) {
    return 'Please enter a name.';
  }
  if (name.length > MAX_NAME_LENGTH) {
    return `Names can be at most ${MAX_NAME_LENGTH} characters.`;
  }
  const lower = name.toLowerCase();
  const duplicate = counters.some(
    c => c.id !== ignoreId && c.name.toLowerCase() === lower
  );
  if (duplicate) {
    return `A counter named "${name}" already exists.`;
  }
  return null;
}

export function isValidTarget(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_TARGET &&
    value <= MAX_TARGET
  );
}

/**
 * Validate a target typed by the user. Returns an error message naming the
 * rule that failed, or null when the (trimmed) input is a valid target.
 */
export function validateTarget(rawTarget: string): string | null {
  const text = rawTarget.trim();
  if (text.length === 0) {
    return 'Please enter a target.';
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(text)) {
    return 'The target must be a number.';
  }
  const target = Number(text);
  if (!Number.isInteger(target)) {
    return 'The target must be a whole number.';
  }
  if (target < MIN_TARGET) {
    return `The target must be at least ${MIN_TARGET}.`;
  }
  if (target > MAX_TARGET) {
    return `The target can be at most ${MAX_TARGET.toLocaleString('en-US')}.`;
  }
  return null;
}

/** Parse a target typed by the user; null when validateTarget rejects it. */
export function parseTarget(rawTarget: string): number | null {
  return validateTarget(rawTarget) === null ? Number(rawTarget.trim()) : null;
}

/** A copy of the counter without a target. */
export function withoutTarget(counter: BoardCounter): BoardCounter {
  const { id, name, value, step } = counter;
  return { id, name, value, step };
}

/** True when the counter has a target and its value is at or above it. */
export function isTargetReached(counter: BoardCounter): boolean {
  return counter.target !== undefined && counter.value >= counter.target;
}

/**
 * Whole-percent progress toward the target, clamped to 0–100, or null when
 * the counter has no target. Rounded down, so 100 means the target is reached.
 */
export function targetProgress(counter: BoardCounter): number | null {
  if (counter.target === undefined) return null;
  const percent = Math.floor((counter.value / counter.target) * 100);
  return Math.min(100, Math.max(0, percent));
}

/**
 * True when a change moved a counter from below its target to at or above it.
 * A counter that had no target before the change never "crosses".
 */
export function crossedTarget(
  before: BoardCounter,
  after: BoardCounter
): boolean {
  return (
    before.target !== undefined &&
    !isTargetReached(before) &&
    isTargetReached(after)
  );
}

/**
 * Turn an unknown parsed value into a valid board. Anything that is not a
 * board yields an empty board; invalid entries are dropped individually;
 * the result never exceeds MAX_COUNTERS.
 */
export function sanitizeBoard(data: unknown): BoardCounter[] {
  if (typeof data !== 'object' || data === null) return [];
  const counters = (data as { counters?: unknown }).counters;
  if (!Array.isArray(counters)) return [];

  const result: BoardCounter[] = [];
  const seenIds = new Set<string>();
  for (const entry of counters) {
    if (result.length >= MAX_COUNTERS) break;
    if (typeof entry !== 'object' || entry === null) continue;
    const { id, name, value, step, target } = entry as Record<string, unknown>;
    if (typeof id !== 'string' || id.length === 0 || seenIds.has(id)) continue;
    if (typeof name !== 'string') continue;
    if (typeof value !== 'number' || !Number.isSafeInteger(value)) continue;
    if (!isStep(step)) continue;
    if (validateName(name, result) !== null) continue;

    seenIds.add(id);
    const counter: BoardCounter = { id, name: name.trim(), value, step };
    // An invalid target is dropped on its own; the counter is kept.
    if (isValidTarget(target)) counter.target = target;
    result.push(counter);
  }
  return result;
}

/** Parse a raw storage string; never throws. */
export function parseBoard(raw: string | null): BoardCounter[] {
  if (raw === null) return [];
  try {
    return sanitizeBoard(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function serializeBoard(counters: readonly BoardCounter[]): string {
  const stored: StoredBoard = { version: 1, counters: [...counters] };
  return JSON.stringify(stored);
}

/** Read the board from storage; storage errors fall back to an empty board. */
export function loadBoard(
  storage: Storage = window.localStorage
): BoardCounter[] {
  try {
    return parseBoard(storage.getItem(BOARD_STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Write the board to storage; storage errors (quota, privacy mode) are ignored. */
export function saveBoard(
  counters: readonly BoardCounter[],
  storage: Storage = window.localStorage
): void {
  try {
    storage.setItem(BOARD_STORAGE_KEY, serializeBoard(counters));
  } catch {
    // Persistence is best-effort; the in-memory board keeps working.
  }
}

export interface BoardSummary {
  count: number;
  total: number;
  /** First-created counter with the highest value, or null when empty. */
  highest: BoardCounter | null;
}

export function summarizeBoard(
  counters: readonly BoardCounter[]
): BoardSummary {
  let total = 0;
  let highest: BoardCounter | null = null;
  for (const c of counters) {
    total += c.value;
    if (highest === null || c.value > highest.value) highest = c;
  }
  return { count: counters.length, total, highest };
}

export interface TargetSummary {
  /** Counters that have a target. */
  withTarget: number;
  /** Counters whose target is reached. */
  reached: number;
}

export function summarizeTargets(
  counters: readonly BoardCounter[]
): TargetSummary {
  let withTarget = 0;
  let reached = 0;
  for (const c of counters) {
    if (c.target === undefined) continue;
    withTarget += 1;
    if (isTargetReached(c)) reached += 1;
  }
  return { withTarget, reached };
}
