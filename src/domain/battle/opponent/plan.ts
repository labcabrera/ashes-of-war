/**
 * A plan for the movement of a whole side. It compares many of them by three steps: its own shots, the answer of the enemy after moving,
 * and its next shots. They are all averages, so nothing is rolled and luck does not decide between two plans.
 */
import type { Point } from '../../map/types.ts';
import type { Pace } from '../../types.ts';
import { bearing, distanceBetween, type Placed } from '../field.ts';
import { turnsOf } from '../objectives.ts';
import { reachOf, REACH_STEP } from '../reach.ts';
import type { BattleView } from '../types.ts';
import { averageShot } from './average.ts';
import { seenFrom, type Place } from './places.ts';
import type { Mind, PlanWeights } from './types.ts';
import { asCombat, choicesOf, enemiesOf, rested } from './worth.ts';

/** Inches between two places of the same unit that are worth comparing. */
const APART = 2.5;
/** Inches between two units of a plan, so that they fit. */
const ROOM = 3.2;
/** Times that every unit is looked at again, from each first plan. */
const SWEEPS = 5;

export interface Plan {
  /** Where each unit goes. Those that stay have no pace. */
  places: Record<string, { at: Point; angle: number; pace?: Pace }>;
  /** Units of both sides that it counts on. */
  alive: string;
  value: number;
}

interface Hit { target: number; worth: number; destroyed: number }
/** For each weapon, what it does to each target. */
type Volley = Hit[][];

export const aliveIn = (view: BattleView) => view.units.filter(({ status }) => status === 'ready').map(({ id }) => id).join();

/** What each weapon of a unit does to each target that it sees. */
function volleyAt(mind: Mind, view: BattleView, unit: Placed, targets: readonly Placed[], turns = false): Volley {
  const weapons = new Map<number, Hit[]>();
  const seen = new Set(seenFrom(mind, view, unit.at, targets).map(({ id }) => id));
  targets.forEach((target, index) => {
    if (!seen.has(target.id)) return;
    const state = turns ? { ...unit, angle: bearing(unit.at, target.at) } : unit;
    const combat = asCombat(view, state, target);
    for (const { weapon, profile, worth, isFull } of choicesOf(mind, combat, state, [target])) {
      const { destroyed } = averageShot(combat, mind.rules, state, { weapon, profile, target, isFull }, mind.memory)!;
      const hits = weapons.get(weapon) ?? [];
      hits.push({ target: index, worth, destroyed });
      weapons.set(weapon, hits);
    }
  });
  return [...weapons.values()];
}

/** Good places of a unit for different reasons, the first one being that of the normal level. */
function candidatesOf(places: Place[], risk: number, most: number): Place[] {
  // A unit that has already moved only has its place.
  if (places.length <= 1) return places;
  const chosen: Place[] = [];
  const stay = places.find(({ pace }) => !pace)!;
  const rankings = [risk, risk * 2.5, risk * 0.3].map((weight) => (place: Place) => place.score + (risk - weight) * place.threat);
  const lists = [...rankings, (place: Place) => place.next - 0.1 * place.threat].map((value) => [...places].sort((a, b) => value(b) - value(a)));
  const add = (place: Place) => {
    if (!chosen.includes(place) && chosen.every((other) => !other.pace || distanceBetween(other.at, place.at) >= APART)) chosen.push(place);
  };
  chosen.push(lists[0]![0]!);
  if (!chosen.includes(stay)) chosen.push(stay);
  for (let step = 0; chosen.length < most && step < places.length; step += 1) for (const list of lists) if (chosen.length < most) add(list[step]!);
  return chosen;
}

/** Where an enemy could shoot from in its turn: its place, and some within reach. */
function answersOf(mind: Mind, view: BattleView, enemy: Placed, most: number): Placed[] {
  const still = rested(enemy);
  const { movement } = mind.rules.units.get(enemy.unitId)!;
  const furthest = Math.max(movement.tactical.crossCountry, movement.tactical.road);
  if (furthest === 0) return [still];
  const reach = reachOf(view, mind.rules, still, 'tactical');
  const placesBy = (step: number): Point[] => {
    const places: Point[] = [];
    for (let dy = -Math.ceil(furthest / step); dy * step <= furthest; dy += 1) {
      for (let dx = -Math.ceil(furthest / step); dx * step <= furthest; dx += 1) {
        const [column, row] = [Math.round((enemy.at.x + dx * step) / REACH_STEP), Math.round((enemy.at.y + dy * step) / REACH_STEP)];
        if ((dx || dy) && column >= 0 && row >= 0 && column < reach.columns && row < reach.rows && reach.used[row * reach.columns + column]! <= 1) {
          places.push({ x: column * REACH_STEP, y: row * REACH_STEP });
        }
      }
    }
    return places;
  };
  let step = Math.max(2, furthest / 2);
  let places = placesBy(step);
  while (places.length > most) places = placesBy(step += 0.5);
  return [still, ...places.map((at): Placed => ({ ...still, at, pace: 'tactical', dugIn: false }))];
}

/** The best plan that it finds. `placesOf` gives the places of a unit, the current one included. */
export function planOf(mind: Mind, units: readonly Placed[], risk: number, weights: PlanWeights, placesOf: (unit: Placed) => Place[]): Plan {
  const { view, rules } = mind;
  // At the end there is nothing to fear, or nothing left to prepare.
  const left = 2 * turnsOf(view, rules) - view.playerTurn;
  const [answer, following, position] = [left > 0 ? weights.answer * risk : 0, left > 1 ? weights.next : 0, left > 0 ? weights.position : 0];
  const enemies = enemiesOf(view, units[0]!.side);
  const candidates = units.map((unit) => candidatesOf(placesOf(unit), left > 0 ? risk : 0, weights.places));
  const stateAt = (unit: Placed, { at, angle, pace }: Place): Placed => ({ ...rested(unit), at, angle, pace, dugIn: pace ? false : unit.dugIn });

  const now = units.map((unit, index) => candidates[index]!.map((place) => volleyAt(mind, view, stateAt(unit, place), enemies)));
  const later = units.map((unit, index) => candidates[index]!.map((place) => volleyAt(mind, view, { ...stateAt(unit, place), pace: undefined }, enemies, true)));
  /** For each enemy and each of its places, what it does to each place of each unit. */
  const answers = enemies.map((enemy) => answersOf(mind, view, enemy, weights.answers).map((there) =>
    units.map((unit, index) => candidates[index]!.map((place) => {
      const hits = volleyAt(mind, view, there, [stateAt(unit, place)], true).flat();
      return { worth: hits.reduce((total, { worth }) => total + worth, 0), destroyed: 1 - hits.reduce((left, hit) => left * (1 - hit.destroyed), 1) };
    }))));

  /** What some volleys win, each weapon at its best target. What is destroyed is no longer worth shooting at. */
  function fire(volley: Volley, alive: number[], share: number): number {
    let won = 0;
    for (const hits of volley) {
      let best: Hit | undefined;
      let most = 0;
      for (const hit of hits) if (hit.worth * alive[hit.target]! > most) [best, most] = [hit, hit.worth * alive[hit.target]!];
      if (!best) continue;
      won += share * most;
      alive[best.target]! *= 1 - share * best.destroyed;
    }
    return won;
  }

  function valueOf(plan: number[]): number {
    const [enemiesLeft, unitsLeft] = [enemies.map(() => 1), units.map(() => 1)];
    let value = 0;
    plan.forEach((choice, index) => {
      value += fire(now[index]![choice]!, enemiesLeft, 1) + position * candidates[index]![choice]!.position;
    });
    answers.forEach((places, enemy) => {
      let best = { worth: 0, destroyed: 0, unit: -1 };
      for (const targets of places) {
        for (let index = 0; index < plan.length; index += 1) {
          const { worth, destroyed } = targets[index]![plan[index]!]!;
          if (worth * unitsLeft[index]! > best.worth) best = { worth: worth * unitsLeft[index]!, destroyed, unit: index };
        }
      }
      if (best.unit < 0) return;
      value -= answer * enemiesLeft[enemy]! * best.worth;
      unitsLeft[best.unit]! *= 1 - enemiesLeft[enemy]! * best.destroyed;
    });
    plan.forEach((choice, index) => {
      value += following * fire(later[index]![choice]!, enemiesLeft, unitsLeft[index]!);
    });
    return value;
  }

  const fits = (plan: number[], index: number, choice: number) => {
    const { at, pace } = candidates[index]![choice]!;
    return !pace || plan.every((other, unit) => unit === index || distanceBetween(candidates[unit]![other]!.at, at) >= ROOM);
  };
  /** Improves a plan one unit at a time, until nothing changes. */
  function improve(plan: number[]): { plan: number[]; value: number } {
    let value = valueOf(plan);
    for (let sweep = 0; sweep < SWEEPS; sweep += 1) {
      let hasChanged = false;
      for (let index = 0; index < plan.length; index += 1) {
        for (let choice = 0; choice < candidates[index]!.length; choice += 1) {
          if (choice === plan[index] || !fits(plan, index, choice)) continue;
          const next = plan.map((old, unit) => (unit === index ? choice : old));
          const nextValue = valueOf(next);
          if (nextValue > value + 1e-9) [plan, value, hasChanged] = [next, nextValue, true];
        }
      }
      if (!hasChanged) break;
    }
    return { plan, value };
  }

  const staying = candidates.map((places) => Math.max(0, places.findIndex(({ pace }) => !pace)));
  /** Everyone goes where a criterion says, if there is room. */
  const startBy = (value: (place: Place) => number) => {
    const plan = [...staying];
    candidates.forEach((places, index) => {
      places.map((place, choice) => ({ choice, value: value(place) })).sort((a, b) => b.value - a.value)
        .some(({ choice }) => fits(plan, index, choice) && ((plan[index] = choice), true));
    });
    return plan;
  };
  const best = [staying, startBy(({ score }) => score), startBy(({ shot, next }) => shot + next), startBy(({ threat }) => -threat)]
    .map(improve).reduce((a, b) => (b.value > a.value ? b : a));
  return {
    value: best.value,
    alive: aliveIn(view),
    places: Object.fromEntries(units.map(({ id }, index) => {
      const { at, angle, pace } = candidates[index]![best.plan[index]!]!;
      return [id, { at, angle, pace }];
    })),
  };
}
