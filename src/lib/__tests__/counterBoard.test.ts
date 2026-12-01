import {
  BOARD_STORAGE_KEY,
  BoardCounter,
  MAX_COUNTERS,
  crossedTarget,
  isTargetReached,
  loadBoard,
  parseBoard,
  parseTarget,
  saveBoard,
  summarizeBoard,
  summarizeTargets,
  targetProgress,
  validateName,
  validateTarget,
  withoutTarget,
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

describe('validateTarget / parseTarget', () => {
  it.each([
    ['', /enter a target/i],
    ['   ', /enter a target/i],
    ['abc', /must be a number/i],
    ['1e3', /must be a number/i],
    ['2.5', /whole number/i],
    ['0', /at least 1/i],
    ['-4', /at least 1/i],
    ['1000001', /at most 1,000,000/i],
  ])('rejects %p', (raw, message) => {
    expect(validateTarget(raw)).toMatch(message);
    expect(parseTarget(raw)).toBeNull();
  });

  it.each([
    ['1', 1],
    [' 10 ', 10],
    ['1000000', 1_000_000],
  ])('accepts %p', (raw, target) => {
    expect(validateTarget(raw)).toBeNull();
    expect(parseTarget(raw)).toBe(target);
  });
});

describe('target progress and reached state', () => {
  const withTarget = (value: number, target?: number) => ({
    ...coffee,
    value,
    target,
  });

  it('has no progress and is never reached without a target', () => {
    expect(targetProgress(coffee)).toBeNull();
    expect(isTargetReached({ ...coffee, value: 1_000_000 })).toBe(false);
  });

  it.each([
    [0, 10, 0, false],
    [5, 10, 50, false],
    [10, 10, 100, true],
    [15, 10, 100, true],
    [-3, 10, 0, false],
    [999_999, 1_000_000, 99, false],
  ])(
    'value %p with target %p is %p%% (reached: %p)',
    (value, target, percent, reached) => {
      expect(targetProgress(withTarget(value, target))).toBe(percent);
      expect(isTargetReached(withTarget(value, target))).toBe(reached);
    }
  );

  it('detects a crossing only from below to at or above the target', () => {
    expect(crossedTarget(withTarget(9, 10), withTarget(10, 10))).toBe(true);
    expect(crossedTarget(withTarget(5, 10), withTarget(15, 10))).toBe(true);
    expect(crossedTarget(withTarget(10, 10), withTarget(11, 10))).toBe(false);
    expect(crossedTarget(withTarget(10, 10), withTarget(9, 10))).toBe(false);
    expect(crossedTarget(withTarget(8, 10), withTarget(9, 10))).toBe(false);
    // Setting a first target that is already met is not a crossing.
    expect(crossedTarget(withTarget(10), withTarget(10, 5))).toBe(false);
  });

  it('withoutTarget removes only the target', () => {
    const cleared = withoutTarget(withTarget(4, 10));
    expect(cleared).toEqual({ id: 'a', name: 'Coffee', value: 4, step: 5 });
    expect('target' in cleared).toBe(false);
  });
});

describe('summarizeTargets', () => {
  it('counts counters with a target and those reached', () => {
    const a = { ...coffee, id: 'a', name: 'A', value: 3, target: 5 };
    const b = { ...tea, id: 'b', name: 'B', value: 7, target: 5 };
    const c = { ...tea, id: 'c', name: 'C', value: 100 };
    expect(summarizeTargets([a, b, c])).toEqual({ withTarget: 2, reached: 1 });
  });

  it('reports zero counters with a target on a board without targets', () => {
    expect(summarizeTargets([coffee, tea])).toEqual({
      withTarget: 0,
      reached: 0,
    });
  });
});

describe('targets in storage', () => {
  it('round-trips targets', () => {
    const withGoal = { ...coffee, target: 30 };
    saveBoard([withGoal, tea]);
    expect(loadBoard()).toEqual([withGoal, tea]);
    expect(loadBoard()[1]).not.toHaveProperty('target');
  });

  it('loads a board saved before targets existed unchanged', () => {
    const raw = JSON.stringify({ version: 1, counters: [coffee, tea] });
    const parsed = parseBoard(raw);
    expect(parsed).toEqual([coffee, tea]);
    parsed.forEach(c => expect(c).not.toHaveProperty('target'));
  });

  it.each([
    ['-1', -1],
    ['"x"', 'x'],
    ['0', 0],
    ['2.5', 2.5],
    ['1000001', 1_000_001],
    ['null', null],
  ])(
    'drops an invalid stored target (%s) but keeps the counter',
    (_l, target) => {
      const raw = JSON.stringify({
        version: 1,
        counters: [
          { ...coffee, target },
          { ...tea, target: 4 },
        ],
      });
      expect(parseBoard(raw)).toEqual([coffee, { ...tea, target: 4 }]);
      expect(parseBoard(raw)[0]).not.toHaveProperty('target');
    }
  );
});
