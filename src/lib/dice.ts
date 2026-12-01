/** A source of uniformly distributed numbers in [0, 1), like Math.random. */
export type RandomSource = () => number;

export const DIE_SIDES = 6;

/** Roll one six-sided die: a uniformly random integer from 1 to 6. */
export function rollDie(random: RandomSource = Math.random): number {
  return Math.floor(random() * DIE_SIDES) + 1;
}

/** Roll `count` independent six-sided dice. */
export function rollDice(
  count: number,
  random: RandomSource = Math.random
): number[] {
  return Array.from({ length: count }, () => rollDie(random));
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
