/**
 * A plan for the movement of a whole side: the places that together give the most points until the end of the battle, without forgetting
 * what each one means for the shots of a unit and for those that it receives.
 */
import { commandRange } from '../../keywords.ts';
import { distanceBetween, isVehicle, profileOf, type Placed } from '../field.ts';
import type { BattleView, Side } from '../types.ts';
import { campaignOf, type Campaign } from './campaign.ts';
import type { Place } from './places.ts';
import type { Mind, PlanWeights } from './types.ts';

/** Inches between two places of the same unit that are worth comparing. */
const APART = 2.5;
/** Inches between two units of a plan, so that they fit. */
const ROOM = 2.9;
/** Inches between friends that are too near. */
const CROWD = 4;
/** Turns to an objective that cannot be reached. */
const FAR = 99;
/** Times that every unit is looked at again, from each first plan. */
const SWEEPS = 6;
/** Plans that are looked at before giving up on changing two units at once. */
const MOST_PLANS = 20_000;

export interface Choice extends Place {
  /** Turns from it to each objective. */
  turns: number[];
}

/** A few places for different reasons: the best ones, those of each objective, and those that lead to it. */
export function choicesFor(places: readonly Place[], unit: Placed, campaign: Campaign, most: number, hurry: number): Choice[] {
  const all = places.map((place): Choice => ({ ...place, turns: campaign.turnsFrom(unit, place.at) }));
  const stay = all.find(({ pace }) => !pace)!;
  const chosen = [stay];
  const count = stay.turns.length;
  const lists = [
    (place: Choice) => place.score,
    // Inside the range, any place holds it, so the best one is that of its shots and its cover.
    ...Array.from({ length: count }, (_, j) => (place: Choice) => (place.turns[j] === 0 ? place.score : -Infinity)),
    ...Array.from({ length: count }, (_, j) => (place: Choice) => (place.turns[j]! > 0 && place.turns[j]! < Infinity ? place.score - hurry * place.turns[j]! : -Infinity)),
  ].map((value) => all.map((place) => ({ place, value: value(place) })).filter(({ value }) => value > -Infinity).sort((a, b) => b.value - a.value));
  for (let step = 0; chosen.length < most && lists.some((list) => step < list.length); step += 1) {
    for (const list of lists) {
      const next = list[step]?.place;
      if (next && next !== stay && chosen.length < most && chosen.every((other) => !other.pace || distanceBetween(other.at, next.at) >= APART)) chosen.push(next);
    }
  }
  return chosen;
}

export interface PlannedUnit { unit: Placed; choices: Choice[] }

/** The place of each unit in the best plan that it finds, in the order given. They are all those of the side: what has moved only has its place. */
export function planOf(mind: Mind, side: Side, units: readonly PlannedUnit[], weights: PlanWeights): Choice[] {
  const { view, rules } = mind;
  const campaign = campaignOf(mind, side, weights);
  const leaders = units.map(({ unit }) => commandRange(profileOf(unit, rules).keywords) ?? -1);
  const canBeLed = units.map(({ unit }) => !isVehicle(unit, rules));
  const known = new Map<string, number>();

  const placesOf = (plan: readonly number[]) => units.map(({ choices }, index) => choices[plan[index]!]!);
  function valueOf(plan: readonly number[]): number {
    const key = plan.join();
    const before = known.get(key);
    if (before !== undefined) return before;
    const places = placesOf(plan);
    let value = 0;
    places.forEach(({ score, at }, index) => {
      value += weights.position * score;
      let isLed = false;
      places.forEach(({ at: other }, friend) => {
        if (friend === index) return;
        const distance = distanceBetween(at, other);
        if (distance < CROWD) value -= mind.weights.crowding / 2;
        if (distance <= leaders[friend]!) isLed = true;
      });
      if (isLed && canBeLed[index]) value += mind.weights.command;
    });
    const left = new Map<string, number>();
    for (const { stops } of places) for (const [id, share] of stops ?? []) left.set(id, (left.get(id) ?? 1) * (1 - weights.shots * share));
    value += mind.weights.objective * campaign.valueOf(new Map(units.map(({ unit }, index) => [unit.id, places[index]!.at])), weights.shots > 0 ? { left } : {});
    known.set(key, value);
    return value;
  }

  const fits = (plan: readonly number[], index: number, choice: number) => {
    const { at, pace } = units[index]!.choices[choice]!;
    return !pace || plan.every((other, friend) => friend === index || distanceBetween(units[friend]!.choices[other]!.at, at) >= ROOM);
  };

  /** Changes a plan one unit at a time, and then two at once, while it improves. */
  function improve(plan: number[], hasPairs: boolean): { plan: number[]; value: number } {
    let value = valueOf(plan);
    const attempt = (next: number[]) => {
      const nextValue = valueOf(next);
      if (nextValue <= value + 1e-6) return false;
      [plan, value] = [next, nextValue];
      return true;
    };
    const improvePair = () => {
      for (let first = 0; first < plan.length; first += 1) {
        for (let second = first + 1; second < plan.length; second += 1) {
          for (let one = 0; one < units[first]!.choices.length; one += 1) {
            for (let other = 0; other < units[second]!.choices.length; other += 1) {
              if (one === plan[first] || other === plan[second]) continue;
              if (known.size >= MOST_PLANS) return false;
              const next = plan.map((old, unit) => (unit === first ? one : unit === second ? other : old));
              if (fits(next, first, one) && fits(next, second, other) && attempt(next)) return true;
            }
          }
        }
      }
      return false;
    };
    for (let sweep = 0; sweep < SWEEPS; sweep += 1) {
      let hasChanged = false;
      for (let index = 0; index < plan.length; index += 1) {
        for (let choice = 0; choice < units[index]!.choices.length; choice += 1) {
          if (choice !== plan[index] && fits(plan, index, choice) && attempt(plan.map((old, unit) => (unit === index ? choice : old)))) hasChanged = true;
        }
      }
      // When no unit improves it alone, two may do it together.
      if (!hasChanged && !(hasPairs && improvePair())) break;
    }
    return { plan, value };
  }

  const staying = units.map(() => 0);
  /** Everyone goes where a criterion says, if there is room. */
  const startBy = (value: (place: Choice) => number) => {
    const plan = [...staying];
    units.forEach(({ choices }, index) => {
      choices.map((place, choice) => ({ choice, value: value(place) })).sort((a, b) => b.value - a.value)
        .some(({ choice }) => fits(plan, index, choice) && ((plan[index] = choice), true));
    });
    return plan;
  };
  const objectives = (view.objectives ?? []).map((_, j) => j);
  const near = ({ turns }: Choice, wanted: readonly number[]) => -Math.min(FAR, ...wanted.map((j) => turns[j]!));
  const starts = [
    staying,
    startBy(({ score }) => score),
    startBy((place) => 10 * near(place, objectives) + 0.01 * place.score),
    // Everything against one, and everything except one.
    ...objectives.map((j) => startBy((place) => 10 * near(place, [j]) + 0.01 * place.score)),
    ...(objectives.length > 2 ? objectives.map((j) => startBy((place) => 10 * near(place, objectives.filter((other) => other !== j)) + 0.01 * place.score)) : []),
  ];
  const best = starts.map((plan) => improve(plan, false)).reduce((a, b) => (b.value > a.value ? b : a));
  return placesOf(improve(best.plan, true).plan);
}

/** Points that a side would win if each enemy were not there, for choosing targets. */
export function stakesOf(mind: Mind, side: Side, weights: PlanWeights, enemies: readonly Placed[]): ReadonlyMap<string, number> {
  const campaign = campaignOf(mind, side, weights);
  const now = campaign.valueOf(new Map());
  return new Map(enemies.map(({ id }) => [id, Math.max(0, campaign.valueOf(new Map(), { without: id }) - now)]));
}

/** Everything of the enemies that the places of a unit depend on, and of itself. */
export const situationOf = (view: BattleView, unit: Placed, risk: number) =>
  JSON.stringify(['places', unit, view.playerTurn, risk, view.units.filter(({ side, status }) => side !== unit.side || status === 'destroyed')]);
