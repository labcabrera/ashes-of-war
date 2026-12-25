/**
 * Movement phase. Units are looked at one by one, always in the same order, so that what is left can be known from the battle alone.
 */
import type { Point } from '../../map/types.ts';
import { PACES } from '../../types.ts';
import { bearing, distanceBetween, isInfantry, isPlaced, paceProblem, planMove, turnBetween, type Placed } from '../field.ts';
import { pointsOf } from '../objectives.ts';
import { reachOf, REACH_STEP, type Reach } from '../reach.ts';
import { isRefusal, type BattleView, type Order, type Side } from '../types.ts';
import { withLuck } from './choose.ts';
import { facingAt, placeOf, roleOf, type Place } from './places.ts';
import { campaignOf } from './campaign.ts';
import { choicesFor, planOf, situationOf as situationAlone, type Choice, type PlannedUnit } from './plan.ts';
import { riskOf } from './posture.ts';
import { isPlanned, type Mind } from './types.ts';
import { enemiesOf } from './worth.ts';

/** Inches between the places that are looked at first, and around the best ones. */
const GRID = 3;
const FINE_GRID = 1.5;
/** Places that are looked at closely. */
const FINALISTS = 3;
/** Shorter movements are not worth the penalty to shoot. */
const SHORTEST = 1;
/** Degrees that are not worth a turn. */
const MIN_TURN = 5;

const ORDER = ['assault', 'command', 'support'] as const;

/** Those that open the way go first. */
function sequenceOf({ view, rules }: Mind, side: Side): Placed[] {
  const rank = (unit: Placed) => ORDER.indexOf(roleOf(unit, rules)) * 2 + (isInfantry(unit, rules) ? 1 : 0);
  return view.units.filter(isPlaced).filter((unit) => unit.side === side)
    .map((unit, index) => ({ unit, index }))
    .sort((a, b) => rank(a.unit) - rank(b.unit) || a.index - b.index)
    .map(({ unit }) => unit);
}

/** The last unit that has moved in this turn. */
function lastMoved({ log }: BattleView): string | undefined {
  for (let index = log.length - 1; index >= 0; index -= 1) {
    const event = log[index]!;
    if (event.type === 'turn') return undefined;
    if (event.type === 'move') return event.unit;
  }
  return undefined;
}

interface Option extends Place {
  gain: number;
  route: Point[];
}

/** Every place that is looked at, with each pace. */
function placesOf(mind: Mind, view: BattleView, unit: Placed, risk: number): Array<Place & { reach: Reach }> {
  const { rules } = mind;
  const found: Array<Place & { reach: Reach }> = [];
  /** Places that a slower pace already reaches: a faster one only makes them worse. */
  const known = new Set<string>();
  for (const pace of PACES) {
    if (paceProblem(rules, unit, pace)) continue;
    const reach = reachOf(view, rules, unit, pace);
    const reached: string[] = [];
    const consider = (at: Point) => {
      const [column, row] = [Math.round(at.x / REACH_STEP), Math.round(at.y / REACH_STEP)];
      if (column < 0 || row < 0 || column >= reach.columns || row >= reach.rows || reach.used[row * reach.columns + column]! > 1) return undefined;
      const place = { x: column * REACH_STEP, y: row * REACH_STEP };
      if (distanceBetween(place, unit.at) < SHORTEST || !reach.mayEnd(place) || known.has(`${column},${row}`)) return undefined;
      reached.push(`${column},${row}`);
      return { ...placeOf(mind, view, unit, place, pace, risk), reach };
    };
    const places: Array<Place & { reach: Reach }> = [];
    const add = (at: Point) => {
      const place = consider(at);
      if (place) places.push(place);
    };
    for (let y = 0; y <= view.map.height; y += GRID) for (let x = 0; x <= view.map.width; x += GRID) add({ x, y });
    for (const { at } of [...places].sort((a, b) => b.score - a.score).slice(0, FINALISTS)) {
      for (const dy of [-FINE_GRID, 0, FINE_GRID]) for (const dx of [-FINE_GRID, 0, FINE_GRID]) if (dx || dy) add({ x: at.x + dx, y: at.y + dy });
    }
    found.push(...places);
    if (isPlanned(mind)) for (const place of reached) known.add(place);
  }
  return found;
}

/** Places that are better than staying, from the best one. */
function optionsOf(mind: Mind, view: BattleView, unit: Placed): Option[] {
  const { weights } = mind;
  const risk = riskOf(mind, unit.side);
  const stay = placeOf(mind, view, unit, unit.at, undefined, risk).score;
  return placesOf(mind, view, unit, risk)
    .map((place) => ({ ...place, gain: place.score - stay }))
    .filter(({ gain }) => gain > weights.move)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 12)
    .flatMap(({ reach, ...place }) => {
      const route = reach.routeTo(place.at);
      return route ? [{ ...place, route }] : [];
    });
}

/** Everything that the places of a unit depend on. Where its friends look does not count, since they turn at the end. */
const situationOf = (view: BattleView, unit: Placed) =>
  JSON.stringify([unit.id, view.playerTurn, view.held, view.objectives && pointsOf(view), view.units.map((other) => ({ ...other, angle: other.side === unit.side ? 0 : other.angle }))]);

function moveOf(mind: Mind, unit: Placed): Order | undefined {
  const { view, rules, places } = mind;
  const key = situationOf(view, unit);
  let options = places.get(key) as Option[] | undefined;
  if (!options) {
    const units = view.units.map((other) => (other.side === unit.side && other.id !== unit.id && !other.pace && isPlaced(other) ? { ...other, angle: 0 } : other));
    options = withLuck(mind, optionsOf(mind, { ...view, units }, unit), unit.id);
    places.set(key, options);
  }
  for (const { at, angle, pace, route } of options) {
    const facing = isInfantry(unit, rules) ? Math.round(bearing(unit.at, at)) % 360 : angle;
    if (!isRefusal(planMove(view, rules, unit, pace!, route, facing))) return { type: 'move', unit: unit.id, pace: pace!, path: route, angle: facing };
  }
  return undefined;
}

/** The best movement of the plan that can be made now. The plan is made again after each one, with what is left to move. */
function plannedMove(mind: Mind, sequence: readonly Placed[]): Order | undefined {
  const { view, rules, weights, places } = mind;
  const plan = weights.plan!;
  const free = sequence.filter(({ pace }) => !pace);
  if (free.length === 0) return undefined;
  const risk = riskOf(mind, view.active);
  const campaign = campaignOf(mind, view.active, plan);
  // Friends do not count here: the plan knows where they will be. Those that have moved only have their place.
  const units = [...free, ...sequence.filter(({ pace }) => pace)].map((unit): PlannedUnit => {
    const key = situationAlone(view, unit, risk);
    let choices = places.get(key) as Choice[] | undefined;
    if (!choices) {
      const alone = { ...view, units: view.units.filter((other) => other.side !== unit.side || other.id === unit.id || other.status !== 'ready') };
      const stay = { ...placeOf(mind, alone, unit, unit.at, unit.pace, risk), pace: undefined, angle: unit.angle };
      choices = choicesFor([stay, ...(unit.pace ? [] : placesOf(mind, alone, unit, risk))], unit, campaign, plan.places, plan.hurry);
      places.set(key, choices);
    }
    return { unit, choices };
  });
  const chosen = planOf(mind, view.active, units, plan);
  for (const [index, unit] of free.entries()) {
    const { at, pace, angle: facing } = chosen[index]!;
    if (!pace) continue;
    const path = reachOf(view, rules, unit, pace).routeTo(at);
    const angle = isInfantry(unit, rules) ? Math.round(bearing(unit.at, at)) % 360 : facing;
    if (path && !isRefusal(planMove(view, rules, unit, pace, path, angle))) return { type: 'move', unit: unit.id, pace, path, angle };
  }
  return undefined;
}

export function movementOrder(mind: Mind): Order {
  const { view } = mind;
  const sequence = sequenceOf(mind, view.active);
  if (enemiesOf(view, view.active).length === 0 && !view.objectives) return { type: 'next' };
  if (isPlanned(mind)) {
    const order = plannedMove(mind, sequence);
    return order ?? turnOrder(mind, sequence) ?? { type: 'next' };
  }
  const last = sequence.findIndex(({ id }) => id === lastMoved(view));
  for (const unit of sequence.slice(last + 1)) {
    const order = unit.pace ? undefined : moveOf(mind, unit);
    if (order) return order;
  }
  return turnOrder(mind, sequence) ?? { type: 'next' };
}

/** Turns those that have stayed, if they need to. */
function turnOrder(mind: Mind, sequence: readonly Placed[]): Order | undefined {
  const { view, rules } = mind;
  for (const unit of sequence) {
    if (unit.pace || isInfantry(unit, rules)) continue;
    const angle = facingAt(mind, view, unit, unit.at);
    if (turnBetween(angle, unit.angle) > MIN_TURN) return { type: 'turn', unit: unit.id, angle };
  }
  return undefined;
}
