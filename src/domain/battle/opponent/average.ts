/**
 * What a shot does on average, going through every result of its dice instead of rolling them. It follows the same steps as
 * `resolveShot`: a test compares both.
 */
import type { WeaponProfile } from '../../types.ts';
import { sum, worthOf } from '../dice.ts';
import { isInfantry, profileOf, type Placed } from '../field.ts';
import { checksOf, damageFor, effectOf, impactFor, planShot, saveFor, sustainedBy, weaponsOf, type Aim } from '../fire.ts';
import { isRefusal, MAX_DISORDER, type BattleRules, type BattleUnit, type BattleView } from '../types.ts';

export interface Average {
  /** Chance of destroying the target. */
  destroyed: number;
  /** Share of what the target still resists that it loses, from 0 to 1. */
  lost: number;
  /** Points of organisation. */
  disorder: number;
}

export const NOTHING: Average = { destroyed: 0, lost: 0, disorder: 0 };

const FACES = [1, 2, 3, 4, 5, 6] as const;
/** Sixes in a row that are followed. More of them change nothing that can be seen. */
const MOST_SIXES = 4;

interface Hits {
  /** Chance of each margin of a hit, from 0 to the highest one that counts. */
  margins: number[];
}

/** An open roll: each 6 is rolled again, and a 1 never completes a hit. The first die can be known to be one of some faces. */
function hitsOf(need: number, maxMargin: number, first: readonly number[] = FACES): Hits {
  const margins = Array<number>(maxMargin + 1).fill(0);
  const add = (total: number, chance: number) => {
    margins[Math.min(maxMargin, Math.max(0, total - need))]! += chance;
  };
  const follow = (before: number, chance: number, sixes: number, faces: readonly number[]) => {
    for (const face of faces) {
      const share = chance / faces.length;
      if (face === 1) {
        // The 1 only counts for the margin of what the sixes had already hit.
        if (sixes > 0 && before >= need) add(before + 1, share);
      } else if (face === 6 && sixes < MOST_SIXES) follow(before + 6, share, sixes + 1, FACES);
      else if (before + face >= need) add(before + face, share);
    }
  };
  follow(0, 1, 0, first);
  return { margins };
}

/** What is left of a target, with the chance of each state. */
type States<State> = Map<number, { state: State; chance: number }>;

function put<State>(states: States<State>, key: number, state: State, chance: number) {
  if (chance <= 0) return;
  const known = states.get(key);
  if (known) known.chance += chance;
  else states.set(key, { state, chance });
}

interface Worn { left: number; disorder: number }
const keyOf = ({ left, disorder }: Worn) => left * (MAX_DISORDER + 1) + disorder;

/** Each hit changes the state of the target by itself, in the order in which they are rolled. */
function wear(start: Worn, shots: Hits[], strike: (states: States<Worn>, worn: Worn, chance: number, margin: number) => void): States<Worn> {
  let states: States<Worn> = new Map([[keyOf(start), { state: start, chance: 1 }]]);
  for (const { margins } of shots) {
    const hit = sum(margins);
    if (hit === 0) continue;
    const after: States<Worn> = new Map();
    for (const { state, chance } of states.values()) {
      if (state.left <= 0) {
        put(after, keyOf(state), state, chance);
        continue;
      }
      put(after, keyOf(state), state, chance * (1 - hit));
      margins.forEach((share, margin) => share > 0 && strike(after, state, chance * share, margin));
    }
    states = after;
  }
  return states;
}

function averageOf(start: Worn, states: States<Worn>): Average {
  const average = { ...NOTHING };
  for (const { state, chance } of states.values()) {
    if (state.left <= 0) average.destroyed += chance;
    average.lost += (chance * (start.left - Math.max(0, state.left))) / start.left;
    average.disorder += chance * (state.disorder - start.disorder);
  }
  return average;
}

/** Casualties that a crew can still take, or hit points of the rest. */
function resistance(target: BattleUnit, rules: BattleRules): number {
  const profile = profileOf(target, rules);
  if (isInfantry(target, rules)) return target.hitPoints;
  return ('casualtiesThreshold' in profile ? profile.casualtiesThreshold ?? Infinity : Infinity) - target.casualties;
}

interface Strike {
  rules: BattleRules;
  target: Placed;
  profile: WeaponProfile;
  shots: Hits[];
}

/** Infantry and crews. */
function checked({ rules, target, profile, shots }: Strike, saveNeed: number | undefined): Average {
  const suppression = profile.suppressionModifier ?? 0;
  const { resilience } = profileOf(target, rules);
  const failing = FACES.filter((face) => face + suppression < resilience);
  const one = failing.includes(1) ? 1 / 6 : 0;
  const rest = failing.length / 6 - one;
  const unsaved = saveNeed === undefined ? 1 : Math.min(1, (saveNeed - 1) / 6);
  const start = { left: resistance(target, rules), disorder: target.disorder };

  const check = (states: States<Worn>, worn: Worn, chance: number) => {
    if (worn.left <= 0) return put(states, keyOf(worn), worn, chance);
    const fail = (points: number, casualty: number, share: number) => {
      const disorder = Math.min(MAX_DISORDER, worn.disorder + points);
      for (const [left, part] of [[worn.left - 1, casualty], [worn.left, 1 - casualty]] as const) {
        put(states, keyOf({ left, disorder }), { left, disorder }, chance * share * part);
      }
    };
    fail(rules.values.naturalOneDisorder, worn.disorder >= rules.values.casualtyDisorder ? unsaved : 0, one);
    fail(1, 0, rest);
    put(states, keyOf(worn), worn, chance * (1 - one - rest));
  };
  // The checks of a hit are the same whatever its margin.
  const equal = shots.map(({ margins }) => ({ margins: [sum(margins)] }));
  return averageOf(start, wear(start, equal, (states, worn, chance) => {
    let now: States<Worn> = new Map([[keyOf(worn), { state: worn, chance }]]);
    for (let left = checksOf(profile); left > 0; left -= 1) {
      const next: States<Worn> = new Map();
      for (const { state, chance: share } of now.values()) check(next, state, share);
      now = next;
    }
    for (const { state, chance: share } of now.values()) put(states, keyOf(state), state, share);
  }));
}

/** Vehicles against armour-piercing ammunition, and guns, which have no armour. */
function pierced({ rules, target, profile, shots }: Strike, from: Placed['at'], at: Placed['at']): Average {
  const { penetrationDie } = rules.values;
  const { penetration, angle, armour } = impactFor(target, from, profile, rules, at);
  const stopped = (profileOf(target, rules).resilience - 1) / 6;
  interface Result { lost: number; disorder: number; chance: number }
  /** By margin, the chance of not going through and that of each number of hit points and points of organisation. */
  const byMargin = new Map<number, { outside: number; results: Result[] }>();
  const resultsOf = (margin: number) => {
    const known = byMargin.get(margin);
    if (known) return known;
    let outside = 0;
    const results: Result[] = [];
    const add = (lost: number, disorder: number, chance: number) => {
      const same = results.find((result) => result.lost === lost && result.disorder === disorder);
      if (same) same.chance += chance;
      else results.push({ lost, disorder, chance });
    };
    for (const die of armour === 0 ? [undefined] : FACES) {
      const excess = penetration + angle + margin + (die === undefined ? 0 : die + penetrationDie) - armour;
      const share = die === undefined ? 1 : 1 / 6;
      if (armour > 0 && excess <= 0) {
        outside += share;
        continue;
      }
      for (const face of FACES) {
        const { hitPoints, disorder } = damageFor(face + (profile.damage ?? 0) + excess, rules.values);
        if (typeof hitPoints === 'number') add(hitPoints, disorder, share / 6);
        else for (const value of FACES) add(worthOf(hitPoints, value), disorder, share / 36);
      }
    }
    const all = { outside, results };
    byMargin.set(margin, all);
    return all;
  };
  const start = { left: target.hitPoints, disorder: target.disorder };
  return averageOf(start, wear(start, shots, (states, worn, chance, margin) => {
    const loseDisorder = (points: number) => Math.min(MAX_DISORDER, worn.disorder + points);
    const { outside, results } = resultsOf(margin);
    const shaken = { left: worn.left, disorder: loseDisorder(1) };
    put(states, keyOf(shaken), shaken, chance * outside * stopped);
    put(states, keyOf(worn), worn, chance * outside * (1 - stopped));
    for (const { lost, disorder, chance: share } of results) {
      const after = { left: Math.max(0, worn.left - lost), disorder: loseDisorder(disorder) };
      put(states, keyOf(after), after, chance * share);
    }
  }));
}

/** Light weapons against vehicles without armour. */
function chipped({ target, shots }: Strike): Average {
  const start = { left: target.hitPoints, disorder: target.disorder };
  return averageOf(start, wear(start, shots, (states, worn, chance) => {
    const after = { ...worn, left: worn.left - 1 };
    put(states, keyOf(after), after, chance);
  }));
}

/** Results that depend only on numbers, remembered between questions. They never change a decision, only how long it takes. */
export type Memory = Map<string, Average>;

/** The average of a shot, or nothing when it is not possible. */
export function averageShot(battle: BattleView, rules: BattleRules, unit: Placed, aim: Aim, memory?: Memory): Average | undefined {
  const shot = planShot(battle, rules, unit, aim);
  if (isRefusal(shot)) return undefined;
  const { target, at = target.at } = aim;
  const carried = weaponsOf(unit, rules)[aim.weapon]!;
  const profile = rules.weapons.get(carried.id)!.profiles.find(({ id }) => id === aim.profile)!;
  const effect = effectOf(target, profile, rules);
  const save = effect === 'checks' ? saveFor(battle, rules, target, unit.at, profile, at, aim.cover)?.need : undefined;
  const impact = effect === 'armour' ? impactFor(target, unit.at, profile, rules, at) : undefined;
  const key = [
    carried.id, profile.id, shot.need, shot.shots, target.unitId, target.hitPoints, target.disorder, target.casualties, save,
    impact && `${impact.penetration + impact.angle}/${impact.armour}`,
  ].join();
  const known = memory?.get(key);
  if (known) return known;

  const { maxMargin } = rules.values;
  const each = hitsOf(shot.need, maxMargin);
  const others = Array.from({ length: shot.shots - 1 }, () => each);
  const resolve = (shots: Hits[]) => {
    const strike = { rules, target, profile, shots };
    return effect === 'checks' ? checked(strike, save) : effect === 'light' ? chipped(strike) : pierced(strike, unit.at, at);
  };
  // With sustained fire the first die decides whether there is another shot, so both cases are apart.
  const again = sustainedBy(profile) ?? Infinity;
  const [without, withMore] = [FACES.filter((face) => face < again), FACES.filter((face) => face >= again)];
  const cases = [
    { faces: without, extra: [] },
    { faces: withMore, extra: [each] },
  ].filter(({ faces }) => faces.length > 0).map(({ faces, extra }) => ({
    share: faces.length / 6,
    result: resolve([hitsOf(shot.need, maxMargin, faces), ...others, ...extra]),
  }));
  const mean = (key: keyof Average) => sum(cases.map(({ share, result }) => share * result[key]));
  const average = { destroyed: mean('destroyed'), lost: mean('lost'), disorder: mean('disorder') };
  memory?.set(key, average);
  return average;
}
