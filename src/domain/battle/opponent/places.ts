/**
 * How good a place is for a unit: what it can shoot from there, and what it receives.
 */
import { COVERS, type Point } from '../../map/types.ts';
import type { Pace } from '../../types.ts';
import { bearing, commandOf, coverOf, distanceBetween, isGun, isInfantry, profileOf, sightBlocker, type Placed } from '../field.ts';
import { weaponsOf } from '../fire.ts';
import { MAX_DISORDER, type BattleRules, type BattleView } from '../types.ts';
import { averageShot } from './average.ts';
import { objectiveGain } from './objectives.ts';
import { isPlanned, type Mind } from './types.ts';
import { asCombat, choicesOf, enemiesOf, friendsOf, nearestTo, rested, volleyOf, type Choice } from './worth.ts';

/** Enemies whose shots are counted at once: the rest will have other targets. */
const MOST_SHOOTERS = 3;
/** Inches between friends that are too near. */
const CROWD = 4;

export type Role = 'assault' | 'support' | 'command';

/** What a unit does best. */
export function roleOf(unit: Placed, rules: BattleRules): Role {
  const { roles = [] } = profileOf(unit, rules);
  if (roles.includes('command')) return 'command';
  return isGun(unit, rules) || roles.includes('machine-gun') || roles.includes('sniper') ? 'support' : 'assault';
}

export const seenFrom = ({ rules }: Mind, view: BattleView, at: Point, units: readonly Placed[]): Placed[] =>
  units.filter((unit) => !sightBlocker(view, rules, at, unit.at));

/** What each enemy that sees a unit could take from it from where they are, from the worst. Any enemy can turn before shooting. */
export function threatsTo(mind: Mind, view: BattleView, unit: Placed, seen: readonly Placed[]): Array<{ enemy: Placed; worth: number }> {
  return seen
    .map((enemy) => {
      const turned = { ...rested(enemy), angle: bearing(enemy.at, unit.at) };
      return { enemy, worth: volleyOf(mind, asCombat(view, turned, unit), turned, [unit]) };
    })
    .filter(({ worth }) => worth > 0)
    .sort((a, b) => b.worth - a.worth);
}

const hasFixedWeapon = (unit: Placed, rules: BattleRules) =>
  isGun(unit, rules) || (weaponsOf(unit, rules).some(({ type }) => type === 'hull') && !weaponsOf(unit, rules).some(({ type }) => type === 'turret'));

/** Where a unit should look at from a place: at its best target if its weapons are fixed, or at its worst threat. */
export function facingAt(mind: Mind, view: BattleView, unit: Placed, at: Point, seen = seenFrom(mind, view, at, enemiesOf(view, unit.side))): number {
  if (isInfantry(unit, mind.rules)) return unit.angle;
  const towards = (enemy: Placed) => Math.round(bearing(at, enemy.at)) % 360;
  const nearest = nearestTo(at, seen.length > 0 ? seen : enemiesOf(view, unit.side));
  if (!nearest) return unit.angle;
  const there = { ...rested(unit), at, angle: towards(nearest) };
  if (hasFixedWeapon(unit, mind.rules)) {
    const targets = seen.map((enemy) => {
      const facing = { ...there, angle: towards(enemy) };
      return { enemy, worth: volleyOf(mind, asCombat(view, facing), facing, [enemy]) };
    });
    const best = targets.reduce<(typeof targets)[number] | undefined>((a, b) => (b.worth > (a?.worth ?? 0) ? b : a), undefined);
    if (best) return towards(best.enemy);
  }
  const [worst] = threatsTo(mind, view, there, seen);
  return towards(worst?.enemy ?? nearest);
}

export interface Place {
  at: Point;
  angle: number;
  pace?: Pace;
  score: number;
  /** Parts of the score: shots of this turn and the next one, shots received, and everything else. */
  shot: number;
  next: number;
  threat: number;
  position: number;
  /** Chance of leaving each enemy without shooting nor holding with the shots of this turn. Only for plans. */
  stops?: ReadonlyMap<string, number>;
}

/** What some shots do to each target, together. */
function stopsOf(mind: Mind, view: BattleView, unit: Placed, choices: readonly Choice[]): ReadonlyMap<string, number> {
  const combat = asCombat(view, unit);
  const stops = new Map<string, number>();
  for (const { weapon, profile, target, isFull } of choices) {
    const { destroyed, disorder } = averageShot(combat, mind.rules, unit, { weapon, profile, target, isFull }, mind.memory)!;
    // Losing its organisation stops a unit only for a time, if it fails its check.
    const stopped = destroyed + ((1 - destroyed) * disorder) / MAX_DISORDER / 2;
    stops.set(target.id, 1 - (1 - (stops.get(target.id) ?? 0)) * (1 - stopped));
  }
  return stops;
}

/** How a unit would do at a place, after moving there with a pace or staying. `risk` is what the threat counts for now. */
export function placeOf(mind: Mind, view: BattleView, unit: Placed, at: Point, pace: Pace | undefined, risk: number): Place {
  const { rules, weights } = mind;
  const enemies = enemiesOf(view, unit.side);
  const seen = seenFrom(mind, view, at, enemies);
  const angle = facingAt(mind, view, unit, at, seen);
  const there: Placed = { ...rested(unit), at, angle, pace, dugIn: pace ? false : unit.dugIn };
  const later: Placed = { ...there, pace: undefined };
  const best = (choices: Choice[]) => choices.reduce((total, { worth }) => total + worth, 0);
  const choicesAs = (state: Placed) => choicesOf(mind, asCombat(view, state), state, seen);
  const nextChoices = choicesAs(later);
  const next = best(nextChoices);
  const threat = threatsTo(mind, view, there, seen).slice(0, MOST_SHOOTERS).reduce((total, { worth }) => total + worth, 0);

  const choices = pace ? choicesAs(there) : nextChoices;
  const shot = best(choices);
  let position = 0;
  const nearest = nearestTo(at, enemies);
  if (nearest) {
    position -= weights.closer[roleOf(unit, rules)] * distanceBetween(at, nearest.at);
    if (threat === 0) position += weights.cover * COVERS.indexOf(coverOf(view, rules, there, nearest.at));
  }
  if (commandOf(asCombat(view, there), there, rules)) position += weights.command;
  position -= weights.crowding * friendsOf(view, unit).filter((friend) => distanceBetween(friend.at, at) < CROWD).length;
  // With a plan, the objectives are counted for the whole side.
  if (!isPlanned(mind)) position += weights.objective * objectiveGain(mind, view, unit, at);
  // Infantry pays for running, and everyone will be seen running.
  if (pace === 'dash' && isInfantry(unit, rules)) position -= (weights.organisation * profileOf(unit, rules).cost * rules.values.dashDisorder) / 6;
  return { at, angle, pace, shot, next, threat, position, ...(isPlanned(mind) && { stops: stopsOf(mind, view, there, choices) }), score: shot + weights.nextShot * next - risk * threat + position };
}
