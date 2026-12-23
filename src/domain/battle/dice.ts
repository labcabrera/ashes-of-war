/**
 * Dice whose rolls depend only on their state (mulberry32), so that a battle can be repeated and reloading changes nothing.
 */
export interface Dice {
  state: number;
  /** One D6. */
  roll(): number;
}

export function diceFrom(state: number): Dice {
  return {
    state,
    roll() {
      this.state = (this.state + 0x6d2b79f5) >>> 0;
      let mixed = this.state;
      mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
      mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
      return 1 + Math.floor((((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32) * 6);
    },
  };
}

/** Each 6 is rolled again. The result is the sum. */
export function openRoll(dice: Dice): number[] {
  const rolls = [dice.roll()];
  while (rolls[rolls.length - 1] === 6) rolls.push(dice.roll());
  return rolls;
}

export const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

const reaches = (total: number): number => (total <= 1 ? 1 : total <= 6 ? (7 - total) / 6 : reaches(total - 6) / 6);

/** Chance that an open roll reaches a total, when a first 1 always fails. */
export const chanceOf = (total: number): number => reaches(Math.max(2, total));
