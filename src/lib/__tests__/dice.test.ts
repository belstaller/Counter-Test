import { rollDice, rollDie, sum } from '../dice';

describe('dice helpers', () => {
  it('maps the edges of [0, 1) to faces 1 and 6', () => {
    expect(rollDie(() => 0)).toBe(1);
    expect(rollDie(() => 0.9999999)).toBe(6);
  });

  it('maps each sixth of the range to one face', () => {
    expect([0, 1, 2, 3, 4, 5].map(i => rollDie(() => (i + 0.5) / 6))).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });

  it('rolls the requested number of dice with the injected source', () => {
    const values = [0.1, 0.5, 0.95];
    expect(rollDice(3, () => values.shift() as number)).toEqual([1, 4, 6]);
  });

  it('sums values', () => {
    expect(sum([4, 1, 6])).toBe(11);
    expect(sum([])).toBe(0);
  });
});
