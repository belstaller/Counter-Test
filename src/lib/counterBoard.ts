/**
 * Counter board domain logic: types, name validation and localStorage
 * persistence. Kept free of React so it can be unit-tested without rendering.
 */

export const BOARD_STORAGE_KEY = 'counter-board';
export const MAX_COUNTERS = 20;
export const MAX_NAME_LENGTH = 40;
export const STEP_OPTIONS = [1, 5, 10] as const;

export type Step = (typeof STEP_OPTIONS)[number];

export interface BoardCounter {
  id: string;
  name: string;
  value: number;
  step: Step;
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
    const { id, name, value, step } = entry as Record<string, unknown>;
    if (typeof id !== 'string' || id.length === 0 || seenIds.has(id)) continue;
    if (typeof name !== 'string') continue;
    if (typeof value !== 'number' || !Number.isSafeInteger(value)) continue;
    if (!isStep(step)) continue;
    if (validateName(name, result) !== null) continue;

    seenIds.add(id);
    result.push({ id, name: name.trim(), value, step });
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
