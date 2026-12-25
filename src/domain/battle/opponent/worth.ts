/**
 * What a shot, or all those of a unit, are worth: points of cost that they take from the enemy on average.
 */
import type { WeaponProfile } from '../../types.ts';
import { coverOf, distanceBetween, isPlaced, profileOf, type Placed } from '../field.ts';
import { firingProblem, groundProfiles, isScarce, weaponsOf, type Aim } from '../fire.ts';
import { MAX_DISORDER, type BattleView, type Cover, type Side } from '../types.ts';
import { partOf } from '../crew.ts';
import { averageShot } from './average.ts';
import { lossPoints } from '../objectives.ts';
import { removalPoints } from './objectives.ts';
import { isPlanned, type Mind } from './types.ts';

export const enemiesOf = (view: BattleView, side: Side): Placed[] => view.units.filter(isPlaced).filter((unit) => unit.side !== side);
export const friendsOf = (view: BattleView, unit: Placed): Placed[] => view.units.filter(isPlaced).filter((other) => other.side === unit.side && other.id !== unit.id);
export const nearestTo = (at: Placed['at'], units: readonly Placed[]): Placed | undefined =>
  units.reduce<Placed | undefined>((best, unit) => (!best || distanceBetween(unit.at, at) < distanceBetween(best.at, at) ? unit : best), undefined);

/** The battle as if it were time to shoot, with some units in another state. Nothing happens in it: it is only asked. */
export function asCombat(view: BattleView, ...changed: Placed[]): BattleView {
  return {
    // Before the first turn, a weapon would seem to be jammed.
    ...view, phase: 'combat', reaction: undefined, playerTurn: Math.max(1, view.playerTurn),
    units: view.units.map((unit) => changed.find(({ id }) => id === unit.id) ?? unit),
  };
}

/** A unit as it will be in its next turn, if it stays. */
export const rested = (unit: Placed): Placed => ({ ...unit, pace: undefined, action: undefined, fired: [], fire: undefined, turret: undefined, watching: false });

/** Points of cost that a shot takes, or 0 when it cannot be made. */
export function worthOf(mind: Mind, view: BattleView, unit: Placed, aim: Aim): number {
  const { rules, weights, memory, dangers } = mind;
  const average = averageShot(view, rules, unit, aim, memory);
  if (!average) return 0;
  const { organisation, finish, objective } = weights;
  // Without all its organisation it does not shoot either.
  const stopped = average.destroyed + ((1 - average.destroyed) * average.disorder) / MAX_DISORDER;
  const points = isPlanned(mind) ? lossPoints(aim.target, rules) : removalPoints(view, rules, aim.target);
  return (dangers?.get(aim.target.id) ?? 0) * stopped + objective * average.destroyed * points + profileOf(aim.target, rules).cost
    * ((1 - finish) * average.lost + finish * average.destroyed + (organisation * average.disorder) / MAX_DISORDER);
}

export interface Choice {
  weapon: number;
  profile: string;
  target: Placed;
  worth: number;
  /** It is one of the shots of a vehicle that fires everything. */
  isFull?: true;
}

/** The best way of shooting of each weapon that can still shoot, without what its crew cannot fire in the same turn. */
export function choicesOf(mind: Mind, view: BattleView, unit: Placed, targets: readonly Placed[], aim: Partial<Aim> = {}): Choice[] {
  const all = separateChoices(mind, view, unit, targets, aim);
  if (aim.isWatch) return all;
  const of = (...parts: Array<ReturnType<typeof partOf>>) => all.filter(({ weapon }) => parts.includes(partOf(unit, mind.rules, weapon)));
  if (of('main').length === 0 || of('crew').length === 0) return all;
  const total = (choices: Choice[]) => choices.reduce((sum, { worth }) => sum + worth, 0);
  const ways = [of('main', 'free'), of('crew', 'free')];
  if (unit.fired.length === 0) ways.push(separateChoices(mind, view, unit, targets, { ...aim, isFull: true }).map((choice) => ({ ...choice, isFull: true as const })));
  return ways.reduce((best, way) => (total(way) > total(best) ? way : best));
}

/** The best way of shooting of each weapon, as if it were the only one. */
function separateChoices(mind: Mind, view: BattleView, unit: Placed, targets: readonly Placed[], aim: Partial<Aim>): Choice[] {
  if (targets.length === 0 || firingProblem(view, unit, aim.isWatch)) return [];
  const { rules, weights } = mind;
  // The cover is the same for every weapon, and finding it takes the longest.
  const covers = targets.map((target) => coverOf(view, rules, target, unit.at, aim.at));
  return weaponsOf(unit, rules).flatMap(({ id }, weapon) => {
    if (!aim.isWatch && unit.fired.includes(weapon)) return [];
    let best: Choice | undefined;
    const consider = (option: WeaponProfile, target: Placed, cover: Cover) => {
      const { id: profile } = option;
      const worth = worthOf(mind, view, unit, { ...aim, weapon, profile, target, cover }) * (isScarce(option) ? weights.scarce : 1);
      if (worth > (best?.worth ?? 0)) best = { weapon, profile, target, worth };
    };
    for (const profile of groundProfiles(rules.weapons.get(id))) targets.forEach((target, index) => consider(profile, target, covers[index]!));
    return best ? [best] : [];
  });
}

/** Everything that a unit can take in one turn. */
export const volleyOf = (mind: Mind, view: BattleView, unit: Placed, targets: readonly Placed[], aim?: Partial<Aim>): number =>
  choicesOf(mind, view, unit, targets, aim).reduce((total, { worth }) => total + worth, 0);
