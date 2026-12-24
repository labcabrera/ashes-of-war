/**
 * Dice of a battle. The rules ask for them in groups, so that they can be rolled at once: by themselves, or by the players,
 * who are asked for each group. Random rolls depend only on their state (mulberry32), so reloading changes nothing.
 */
import type { Modifier } from './types.ts';

export const ROLL_KINDS = ['initiative', 'morale', 'recover', 'shot', 'again', 'reliability', 'suppression', 'save', 'penetration', 'resilience', 'damage', 'lost'] as const;
export type RollKind = (typeof ROLL_KINDS)[number];

/** Something that is added to a die, or compared to decide it. */
export interface RollPart {
  key: Modifier['key'] | (typeof ROLL_PARTS)[number];
  value: number;
  /** Added by the players. */
  isAdded?: boolean;
}
export const ROLL_PARTS = ['rolled', 'suppression', 'explosive', 'damage', 'excess', 'normal', 'critical', 'penetration', 'angle', 'margin', 'dieModifier', 'penetrationDie', 'armour', 'command'] as const;

/** What a die is rolled for. */
export interface DieRequest {
  unit?: string;
  side?: 0 | 1;
  /** Result that it needs. It can be more than 6 when sixes are rolled again. */
  need?: number;
  /** What is added to the result. */
  bonus?: number;
  /** Rolled as a D3: half of the die, rounding up. */
  isD3?: boolean;
  /** Value of the profile that has to be reached. `need` is what is left of it for the die, without its `parts`. */
  goal?: number;
  /** What makes up the bonus. */
  parts?: RollPart[];
  /** How a hit compares with the armour: it goes through when they add up to more than 0. */
  impact?: RollPart[];
  /** A 1 fails, even when it would be enough. */
  failsOnOne?: boolean;
  /** A 6 is rolled again, only once. */
  isOpen?: boolean;
}

export interface RollRequest {
  kind: RollKind;
  dice: DieRequest[];
}

export interface Dice {
  state: number;
  /** One D6. */
  roll(): number;
  /** The results of a group of dice, in their order. */
  ask(request: RollRequest): number[];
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
    ask({ dice }) {
      return dice.map(() => this.roll());
    },
  };
}

/** Thrown to stop an order when it needs a group that nobody has rolled yet. */
export class RollNeeded {
  readonly request: RollRequest;
  /** What the dice give by themselves. */
  readonly random: number[];
  /** State of the dice after them. */
  readonly state: number;

  constructor(request: RollRequest, random: number[], state: number) {
    this.request = request;
    this.random = random;
    this.state = state;
  }
}

/**
 * Results of rolling some dice of a group again. They come from the state of the dice and from how many times the group has been
 * rolled again, apart from the results of the next groups.
 */
export function rollAgain({ state }: Pick<RollNeeded, 'state'>, times: number, count: number): number[] {
  const dice = diceFrom((state ^ Math.imul(times, 0x9e3779b9)) >>> 0);
  return Array.from({ length: count }, () => dice.roll());
}

/** Dice that the players have already rolled, group by group. The state changes as if they were random. */
export function diceRolled(state: number, groups: ReadonlyArray<readonly number[]>): Dice {
  const dice = diceFrom(state);
  let used = 0;
  return {
    ...dice,
    ask(request) {
      if (request.dice.length === 0) return [];
      const random = request.dice.map(() => this.roll());
      const given = groups[used];
      if (!given) throw new RollNeeded(request, random, this.state);
      used += 1;
      if (given.length !== random.length || given.some((value) => !Number.isInteger(value) || value < 1 || value > 6)) throw new Error('Wrong dice');
      return [...given];
    },
  };
}

/** What a die is worth for what it was rolled, with its bonus. */
export const worthOf = ({ bonus = 0, isD3 }: DieRequest, value: number): number => (isD3 ? Math.ceil(value / 2) : value) + bonus;

export type Outcome = 'pass' | 'fail' | 'again';

/** What a result means, if it is compared with something. */
export function outcomeOf({ need, failsOnOne, isOpen }: DieRequest, value: number): Outcome | undefined {
  if (need === undefined) return undefined;
  if (failsOnOne && value === 1) return 'fail';
  if (isOpen && value === 6) return 'again';
  return value >= need ? 'pass' : 'fail';
}

export const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** The most that an open roll can give: two sixes. */
export const MAX_ROLL = 12;

/** What an open roll gives. A 1 after the 6 adds nothing. */
export const openTotal = ([first = 0, second = 0]: readonly number[]): number => first + (second === 1 ? 0 : second);

/** Chance that an open roll reaches a total, which a 1 never completes. */
export const chanceOf = (total: number): number => (total > MAX_ROLL ? 0 : total <= 6 ? (7 - Math.max(2, total)) / 6 : chanceOf(total - 6) / 6);

/** Dice in a row that are rolled for the same thing. */
export function groupsOf(dice: readonly DieRequest[]): Array<{ die: DieRequest; indexes: number[] }> {
  const groups: Array<{ die: DieRequest; indexes: number[] }> = [];
  dice.forEach((die, index) => {
    const last = groups[groups.length - 1];
    if (last && JSON.stringify(last.die) === JSON.stringify(die)) last.indexes.push(index);
    else groups.push({ die, indexes: [index] });
  });
  return groups;
}
