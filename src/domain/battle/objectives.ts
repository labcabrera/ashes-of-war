/**
 * Objectives of a battle: where they are, who controls them, and the points of each side.
 */
import type { BattleMap, Point } from '../map/types.ts';
import { distanceBetween, isPlaced, profileOf } from './field.ts';
import type { Battle, BattleRules, BattleUnit, BattleView, Objective, ObjectiveLayout, Side } from './types.ts';

const round = (value: number) => Math.round(value * 10) / 10;

/**
 * Places a layout on a map. The middle line is halfway between the edges of the zones that face each other, so that both sides are
 * always at the same distance, wherever their zones are.
 */
export function placeLayout({ objectives }: Pick<ObjectiveLayout, 'objectives'>, { width, height, zones }: Pick<BattleMap, 'width' | 'height' | 'zones'>): Objective[] {
  const centres = zones.map((zone) => ({ x: zone.x + zone.width / 2, y: zone.y + zone.height / 2 })) as [Point, Point];
  const isUpright = Math.abs(centres[0].y - centres[1].y) >= Math.abs(centres[0].x - centres[1].x);
  const spans = zones.map((zone) => (isUpright ? [zone.y, zone.y + zone.height] : [zone.x, zone.x + zone.width]) as [number, number]).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const [near, far] = [spans[0]![1], spans[1]![0]];
  const [middle, toZone] = [(near + far) / 2, Math.max(0, (far - near) / 2)];
  const half = (isUpright ? width : height) / 2;
  const places = objectives.map(({ along, across }): Point => {
    const [front, depth] = [round(half * (1 + along)), round(middle + across * toZone)];
    return isUpright ? { x: front, y: depth } : { x: depth, y: front };
  });
  // Without room between the zones, some may fall at the same place.
  return places
    .filter((place, index) => places.findIndex(({ x, y }) => x === place.x && y === place.y) === index)
    .map((place, index) => ({ id: String(index + 1), ...place }));
}

/** Whether a unit counts for an objective. */
export const isHolding = (unit: BattleUnit, objective: Point, { values }: BattleRules): boolean =>
  isPlaced(unit) && !unit.shaken && distanceBetween(unit.at, objective) <= values.objectives.range;

/** Units of each side that count for an objective. */
export function holdersOf({ units }: Pick<BattleView, 'units'>, rules: BattleRules, objective: Point): [number, number] {
  const count = (side: Side) => units.filter((unit) => unit.side === side && isHolding(unit, objective, rules)).length;
  return [count(0), count(1)];
}

/** The side with more units, or null. */
export function controlOf(battle: Pick<BattleView, 'units'>, rules: BattleRules, objective: Point): Side | null {
  const [a, b] = holdersOf(battle, rules, objective);
  return a === b ? null : a > b ? 0 : 1;
}

/** Turns of each player. */
export const turnsOf = ({ turns }: Pick<Battle, 'turns'>, { values }: BattleRules) => turns ?? values.turns;

/** Points of both sides, from what the log says. */
export function pointsOf({ log }: Pick<BattleView, 'log'>): [number, number] {
  const points: [number, number] = [0, 0];
  for (const event of log) if (event.type === 'score') points[event.side] += event.points;
  return points;
}

/** What the rival scores when a unit is lost. */
export function lossPoints(unit: BattleUnit, rules: BattleRules): number {
  const { low, medium, high } = rules.values.destroyed;
  const { cost } = profileOf(unit, rules);
  return cost <= low.upTo ? low.points : cost <= medium.upTo ? medium.points : high.points;
}
