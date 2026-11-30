import {
  BOARD_STORAGE_KEY,
  BoardCounter,
  MAX_COUNTERS,
  loadBoard,
  parseBoard,
  saveBoard,
  summarizeBoard,
  validateName,
} from '../counterBoard';

const coffee: BoardCounter = { id: 'a', name: 'Coffee', value: 3, step: 5 };
const tea: BoardCounter = { id: 'b', name: 'Tea', value: -2, step: 1 };

beforeEach(() => {
  localStorage.clear();
});

describe('validateName', () => {
  it('accepts a trimmed unique name', () => {
    expect(validateName('  Water ', [coffee])).toBeNull();
  });

  it('rejects empty and whitespace-only names', () => {
    expect(validateName('', [])).toMatch(/enter a name/i);
    expect(validateName('   ', [])).toMatch(/enter a name/i);
  });

  it('rejects names over 40 characters but accepts exactly 40', () => {
    expect(validateName('x'.repeat(41), [])).toMatch(/at most 40/i);
    expect(validateName('x'.repeat(40), [])).toBeNull();
  });

  it('rejects case-insensitive duplicates', () => {
    expect(validateName('  coffee ', [coffee])).toMatch(/already exists/i);
  });

  it('ignores the counter being renamed', () => {
    expect(validateName('COFFEE', [coffee, tea], 'a')).toBeNull();
    expect(validateName('tea', [coffee, tea], 'a')).toMatch(/already exists/);
  });
});

describe('saveBoard / loadBoard', () => {
  it('round-trips names, values, steps and order', () => {
    saveBoard([tea, coffee]);
    expect(loadBoard()).toEqual([tea, coffee]);
  });

  it('writes under its own key, not the theme key', () => {
    localStorage.setItem('theme', 'dark');
    saveBoard([coffee]);
    expect(localStorage.getItem(BOARD_STORAGE_KEY)).not.toBeNull();
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('returns an empty board when nothing is stored', () => {
    expect(loadBoard()).toEqual([]);
  });

  it('returns an empty board when storage throws', () => {
    const throwing = {
      getItem: () => {
        throw new Error('denied');
      },
    } as unknown as Storage;
    expect(loadBoard(throwing)).toEqual([]);
  });

  it('does not throw when writing fails', () => {
    const throwing = {
      setItem: () => {
        throw new Error('quota');
      },
    } as unknown as Storage;
    expect(() => saveBoard([coffee], throwing)).not.toThrow();
  });
});

describe('parseBoard – corrupt data', () => {
  it.each([
    ['invalid JSON', '{not json'],
    ['null', 'null'],
    ['a number', '42'],
    ['an array', '[1,2,3]'],
    ['missing counters', '{"version":1}'],
    ['non-array counters', '{"counters":"nope"}'],
  ])('falls back to an empty board for %s', (_label, raw) => {
    expect(parseBoard(raw)).toEqual([]);
  });

  it('drops only the invalid entries', () => {
    const raw = JSON.stringify({
      version: 1,
      counters: [
        coffee,
        { id: 'c', name: 'Bad value', value: 'ten', step: 1 },
        { id: 'd', name: 'Bad step', value: 1, step: 3 },
        { id: 'e', name: '', value: 1, step: 1 },
        { id: 'f', name: 'x'.repeat(41), value: 1, step: 1 },
        { id: 'g', name: 'coffee', value: 1, step: 1 },
        { id: 'a', name: 'Same id', value: 1, step: 1 },
        { name: 'No id', value: 1, step: 1 },
        { id: 'h', name: 'Float', value: 1.5, step: 1 },
        null,
        'string',
        tea,
      ],
    });
    expect(parseBoard(raw)).toEqual([coffee, tea]);
  });

  it(`keeps at most ${MAX_COUNTERS} counters`, () => {
    const counters = Array.from({ length: 30 }, (_, i) => ({
      id: `id-${i}`,
      name: `C${i}`,
      value: i,
      step: 1,
    }));
    const parsed = parseBoard(JSON.stringify({ counters }));
    expect(parsed).toHaveLength(MAX_COUNTERS);
    expect(parsed[0].name).toBe('C0');
  });
});

describe('summarizeBoard', () => {
  it('summarises an empty board', () => {
    expect(summarizeBoard([])).toEqual({ count: 0, total: 0, highest: null });
  });

  it('computes count, total and the highest counter', () => {
    const a = { ...coffee, name: 'A', value: 3 };
    const b = { ...tea, name: 'B', value: 7 };
    expect(summarizeBoard([a, b])).toEqual({ count: 2, total: 10, highest: b });
  });

  it('keeps the first-created counter on ties', () => {
    const a = { ...coffee, value: 4 };
    const b = { ...tea, value: 4 };
    expect(summarizeBoard([a, b]).highest).toBe(a);
  });
});
