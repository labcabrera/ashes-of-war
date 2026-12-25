/**
 * Where to start: the zone, and the place of each unit in it.
 */
import { COVERS, type Point } from '../../map/types.ts';
import { distanceBetween, groundAt, isGun, isInfantry, isPlaced, isRaised, placeProblem, profileOf, sightBlocker, type Placed } from '../field.ts';
import { frontOf, isWaiting } from '../force.ts';
import type { BattleUnit, Order, Side } from '../types.ts';
import { objectiveGain } from './objectives.ts';
import { placeOf, roleOf } from './places.ts';
import { riskOf } from './posture.ts';
import { campaignOf } from './campaign.ts';
import { isPlanned, type Mind } from './types.ts';
import { withLuck } from './choose.ts';
import { enemiesOf } from './worth.ts';

/** Inches between the places that are tried, and between those that are looked at from them. */
const GRID = 3;
const VIEWS = 12;
/** Points for seeing all the table from a place, for each level of cover in it and for a hill. */
const VALUES = { assault: { sight: 1, cover: 0.4, forward: 2 }, support: { sight: 3, cover: 1, forward: 0 }, command: { sight: 0, cover: 0.6, forward: 0.5 } } as const;
const RAISED = 0.5;

function gridOf({ x, y, width, height }: { x: number; y: number; width: number; height: number }, step: number): Point[] {
  const [columns, rows] = [Math.max(1, Math.floor(width / step)), Math.max(1, Math.floor(height / step))];
  return Array.from({ length: rows }, (_, row) => Array.from({ length: columns }, (__, column) => ({
    x: Math.round((x + ((column + 0.5) * width) / columns) * 10) / 10, y: Math.round((y + ((row + 0.5) * height) / rows) * 10) / 10,
  }))).flat();
}

/** Share of the rest of the table that is seen from a place. */
function sightFrom({ view, rules }: Mind, at: Point, side: Side): number {
  const { zones, width, height } = view.map;
  const own = zones[side];
  const others = gridOf({ x: 0, y: 0, width, height }, VIEWS).filter(({ x, y }) => x < own.x || y < own.y || x > own.x + own.width || y > own.y + own.height);
  return others.filter((point) => !sightBlocker(view, rules, at, point)).length / Math.max(1, others.length);
}

const shelterAt = ({ view, rules }: Mind, at: Point) => COVERS.indexOf(groundAt(view, rules, at).cover) + (isRaised(view, at) ? RAISED : 0);

/** The zone with more cover, hills and open lines. */
export function zoneOrder(mind: Mind): Order {
  const values = mind.view.map.zones.map((zone, side) => {
    const points = gridOf(zone, 6);
    return points.reduce((total, at) => total + shelterAt(mind, at) * 0.5 + sightFrom(mind, at, side as Side), 0) / points.length;
  });
  if (isPlanned(mind)) {
    const { view, weights } = mind;
    const [first, second] = view.map.zones;
    values.forEach((_, zone) => {
      // The zones are exchanged when the side takes the one that is not its own.
      const chosen = { ...mind, view: zone === view.active ? view : { ...view, map: { ...view.map, zones: [second, first] as typeof view.map.zones } } };
      values[zone]! += weights.plan!.zone * campaignOf(chosen, view.active, weights.plan!, assumedPlaces(chosen)).valueOf(new Map());
    });
  }
  return { type: 'chooseZone', zone: values[1]! > values[0]! ? 1 : 0 };
}

/** Infantry says little of what is coming. Tanks wait until the guns of the enemy are seen. */
function nextUnit({ view, rules }: Mind): BattleUnit | undefined {
  const rank = (unit: BattleUnit) => (isInfantry(unit, rules) ? (profileOf(unit, rules).roles?.includes('command') ? 1 : 0) : isGun(unit, rules) ? 2 : 3);
  return view.units.filter((unit) => unit.side === view.active && isWaiting(unit))
    .reduce<BattleUnit | undefined>((best, unit) => (!best || rank(unit) < rank(best) ? unit : best), undefined);
}

/** Those that are not on the table yet, spread along the middle of their zone. */
function assumedPlaces({ view }: Mind): Map<string, Point> {
  const places = new Map<string, Point>();
  view.map.zones.forEach(({ x, y, width, height }, side) => {
    const waiting = view.units.filter((unit) => unit.side === side && isWaiting(unit));
    waiting.forEach(({ id }, index) => {
      const share = (index + 0.5) / waiting.length;
      places.set(id, width >= height ? { x: x + width * share, y: y + height / 2 } : { x: x + width / 2, y: y + height * share });
    });
  });
  return places;
}

/** With a plan, what a place is worth for the whole battle. */
function planValue(mind: Mind, unit: BattleUnit): ((at: Point) => number) | undefined {
  if (!isPlanned(mind)) return undefined;
  const { plan, objective } = mind.weights;
  const campaign = campaignOf(mind, unit.side, plan!, assumedPlaces(mind));
  return (at) => objective * campaign.valueOf(new Map([[unit.id, at]])) - plan!.near * Math.min(...campaign.turnsFrom(unit, at));
}

export function deploymentOrder(mind: Mind): Order {
  const { view, rules } = mind;
  if (view.deploying) return { type: 'next' };
  const unit = nextUnit(mind);
  if (!unit) return { type: 'next' };
  const side = unit.side;
  const angle = frontOf(view, side);
  const front = view.map.zones[side === 0 ? 1 : 0];
  const target = { x: front.x + front.width / 2, y: front.y + front.height / 2 };
  const depth = Math.max(view.map.width, view.map.height);
  const risk = riskOf(mind, side);
  const isSeen = enemiesOf(view, side).length > 0;
  const planned = planValue(mind, unit);
  const friends = view.units.filter(isPlaced).filter((other) => other.side === side);

  const options = gridOf(view.map.zones[side], GRID)
    .filter((at) => !placeProblem(view, rules, unit, at, angle))
    .map((at) => {
      const there: Placed = { ...unit, at, angle };
      const { sight, cover, forward } = VALUES[roleOf(there, rules)];
      const alone = sight * sightFrom(mind, at, side) + cover * shelterAt(mind, at)
        - (forward * Math.abs(angle % 180 === 90 ? target.y - at.y : target.x - at.x)) / depth
        // Spread along the zone.
        - friends.filter((friend) => distanceBetween(friend.at, at) < 6).length * 0.3;
      const faced = isSeen ? placeOf(mind, view, there, at, undefined, risk) : undefined;
      return { at, gain: alone + (planned ? planned(at) + (faced?.score ?? 0) : faced?.score ?? mind.weights.objective * objectiveGain(mind, view, there, at)), angle: faced && !isInfantry(unit, rules) ? faced.angle : angle };
    })
    .sort((a, b) => b.gain - a.gain);
  const least = Math.min(...options.map(({ gain }) => gain));
  // Counted from the worst one, since they can all be negative.
  for (const { at, angle: facing } of withLuck(mind, options.map((option) => ({ ...option, gain: option.gain - least })), unit.id)) {
    if (!placeProblem(view, rules, unit, at, facing)) return { type: 'place', unit: unit.id, at, angle: facing };
  }
  return { type: 'autoPlace', unit: unit.id };
}
