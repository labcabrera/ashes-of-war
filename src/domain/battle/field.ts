/**
 * What happens on the table: room for the units, movement, sight, cover and facing.
 */
import { contains, crosses, effectsOf, rotate, terrainAt, toLocal } from '../map/geometry.ts';
import { COVERS, type AreaElement, type MapElement, type Point, type TerrainEffects, type TerrainKind } from '../map/types.ts';
import type { Facing, Pace, Unit } from '../types.ts';
import { MAX_DISORDER, type BattleRules, type BattleUnit, type BattleValues, type BattleView, type ReasonKey, type Refusal } from './types.ts';

/** A unit on the table. */
export type Placed = BattleUnit & { at: Point };

export const isPlaced = (unit: BattleUnit): unit is Placed => unit.status === 'ready' && unit.at !== undefined;
export const distanceBetween = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const profileOf = (unit: BattleUnit, rules: BattleRules) => rules.units.get(unit.unitId)!;
export const isGun = (unit: BattleUnit, rules: BattleRules) => profileOf(unit, rules).type.startsWith('towed-');
export const isInfantry = (unit: BattleUnit, rules: BattleRules) => profileOf(unit, rules).type === 'infantry';
export const isVehicle = (unit: BattleUnit, rules: BattleRules) => !isInfantry(unit, rules) && !isGun(unit, rules);

/** Inches at which a unit has others in command. Undefined without the HQ ability. A radio only helps the HQ of a company. */
export function commandRange({ command }: Pick<BattleUnit, 'command'>, { keywords }: Pick<Unit, 'keywords'>, { commandRange: { normal, radio } }: BattleValues): number | undefined {
  if (!command) return undefined;
  return command === 'company' && keywords?.includes('radio') ? radio : normal;
}

/** Whether an HQ can help a unit: those that are vehicles help vehicles, and the rest, infantry and guns. */
export const canCommand = (leader: BattleUnit, unit: BattleUnit, rules: BattleRules) => isVehicle(leader, rules) === isVehicle(unit, rules);

/** The nearest HQ that has a unit in command. */
export function commandOf(battle: Pick<BattleView, 'units'>, unit: BattleUnit, rules: BattleRules): Placed | undefined {
  if (!isPlaced(unit)) return undefined;
  const distance = (other: Placed) => distanceBetween(other.at, unit.at);
  return battle.units
    .filter(isPlaced)
    .filter((other) => other.id !== unit.id && other.side === unit.side && !other.shaken && other.disorder < MAX_DISORDER
      && canCommand(other, unit, rules) && distance(other) <= (commandRange(other, profileOf(other, rules), rules.values) ?? -1))
    .sort((a, b) => distance(a) - distance(b))[0];
}

export const sizeOf = (unit: BattleUnit, { values, ...rules }: BattleRules) =>
  values.sizes[isInfantry(unit, { values, ...rules }) ? 'infantry' : 'vehicle'];

/** Direction from one point to another, in degrees clockwise from the right. */
export const bearing = (from: Point, to: Point) => ((Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI + 360) % 360;
/** Difference between two directions, from 0 to 180. */
export const turnBetween = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** Terrain of the map plus the vehicles destroyed on it. */
export function elementsOf(battle: BattleView, rules: BattleRules): MapElement[] {
  const wrecks = battle.units
    .filter((unit) => unit.status === 'destroyed' && unit.at && isVehicle(unit, rules))
    .map((unit): AreaElement => ({
      id: `wreck-${unit.id}`, kind: 'ruins', ...unit.at!, ...sizeOf(unit, rules), angle: unit.angle, effects: rules.values.wreck,
    }));
  return [...battle.map.elements, ...wrecks];
}

export const groundAt = (battle: BattleView, rules: BattleRules, point: Point): TerrainEffects =>
  terrainAt({ elements: elementsOf(battle, rules) }, point, rules.terrain);

/** Corners of a unit at a place. */
function corners(unit: BattleUnit, at: Point, angle: number, rules: BattleRules): Point[] {
  const { width, height } = sizeOf(unit, rules);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
    const corner = rotate({ x: (x! * width) / 2, y: (y! * height) / 2 }, angle);
    return { x: at.x + corner.x, y: at.y + corner.y };
  });
}

/** Two rectangles are apart when they are along the direction of one of their sides. */
function rectanglesOverlap(a: Point[], b: Point[]): boolean {
  for (const shape of [a, b]) {
    for (let side = 0; side < 2; side += 1) {
      const [x, y] = [shape[side + 1]!.x - shape[side]!.x, shape[side + 1]!.y - shape[side]!.y];
      let [leastA, mostA, leastB, mostB] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let corner = 0; corner < 4; corner += 1) {
        const [first, second] = [a[corner]!.x * x + a[corner]!.y * y, b[corner]!.x * x + b[corner]!.y * y];
        leastA = Math.min(leastA, first);
        mostA = Math.max(mostA, first);
        leastB = Math.min(leastB, second);
        mostB = Math.max(mostB, second);
      }
      if (mostA <= leastB || mostB <= leastA) return false;
    }
  }
  return true;
}

const facingOf = (unit: BattleUnit, angle: number, rules: BattleRules) => (isInfantry(unit, rules) ? 0 : angle);

/** Whether a unit that goes in a straight line would be over any of some others, which do not move. It is much faster than asking for each place. */
export function collisionAlong(rules: BattleRules, unit: BattleUnit, angle: number, others: readonly Placed[]): (at: Point) => boolean {
  if (others.length === 0) return () => false;
  const shape = corners(unit, { x: 0, y: 0 }, facingOf(unit, angle, rules), rules);
  const shapes = others.map((other) => ({ at: other.at, shape: corners(other, other.at, facingOf(other, other.angle, rules), rules) }));
  return (at) => shapes.some((other) => distanceBetween(other.at, at) < 3 && rectanglesOverlap(shape.map(({ x, y }) => ({ x: x + at.x, y: y + at.y })), other.shape));
}

/** Units that occupy the place where another one would be. */
export function unitsUnder(battle: BattleView, rules: BattleRules, unit: BattleUnit, at: Point, angle: number): BattleUnit[] {
  const shape = corners(unit, at, facingOf(unit, angle, rules), rules);
  return battle.units.filter((other) =>
    other.id !== unit.id && isPlaced(other) && distanceBetween(other.at, at) < 3
      && rectanglesOverlap(shape, corners(other, other.at, facingOf(other, other.angle, rules), rules)));
}

const isOnTable = ({ map }: BattleView, { x, y }: Point) => x >= 0 && y >= 0 && x <= map.width && y <= map.height;

/** Why a unit cannot be left at a place of its zone. */
export function placeProblem(battle: BattleView, rules: BattleRules, unit: BattleUnit, at: Point, angle: number): ReasonKey | undefined {
  const zone = battle.map.zones[unit.side];
  if (at.x < zone.x || at.y < zone.y || at.x > zone.x + zone.width || at.y > zone.y + zone.height) return 'zone';
  if (groundAt(battle, rules, at).movement === 'impassable') return 'impassable';
  return unitsUnder(battle, rules, unit, at, angle).length > 0 ? 'occupied' : undefined;
}

export interface Walk {
  /** Places gone through, from the start to the end. */
  steps: Point[];
  end: Point;
  distance: number;
  /** Share of the movement that was used, from 0 to 1. */
  used: number;
  /** What stopped it before the end of the path. */
  stoppedBy?: 'reach' | 'impassable' | 'edge' | 'enemy';
}

const STEP = 0.25;

/** Follows a path until its end, or as far as the unit can go. */
export function walk(battle: BattleView, rules: BattleRules, unit: Placed, pace: Pace, path: Point[]): Walk {
  const speeds = profileOf(unit, rules).movement[pace];
  const elements = elementsOf(battle, rules);
  const steps = [unit.at];
  let [used, distance] = [0, 0];
  let here = unit.at;
  const done = (stoppedBy?: Walk['stoppedBy']): Walk => ({ steps, end: here, distance, used, stoppedBy });
  for (const target of path) {
    const angle = bearing(here, target);
    for (let left = distanceBetween(here, target); left > 1e-6; left = distanceBetween(here, target)) {
      let length = Math.min(STEP, left);
      const after = (inches: number) => ({ x: here.x + ((target.x - here.x) * inches) / left, y: here.y + ((target.y - here.y) * inches) / left });
      let next = after(length);
      if (!isOnTable(battle, next)) return done('edge');
      if (terrainAt({ elements }, next, rules.terrain).movement === 'impassable') return done('impassable');
      // Each step costs what the terrain in its middle does.
      const { movement } = terrainAt({ elements }, { x: (here.x + next.x) / 2, y: (here.y + next.y) / 2 }, rules.terrain);
      if (movement === 'impassable') return done('impassable');
      const speed = speeds[movement];
      // The last step may be shorter.
      const isLast = length > (1 - used) * speed + 1e-6;
      if (isLast) {
        length = (1 - used) * speed;
        if (length < 0.01) return done('reach');
        next = after(length);
      }
      if (unitsUnder(battle, rules, unit, next, angle).some(({ side }) => side !== unit.side)) return done('enemy');
      used += length / speed;
      distance += length;
      here = next;
      steps.push(next);
      if (isLast) return done('reach');
    }
  }
  // Without the dust that adding many steps leaves.
  here = { x: Math.round(here.x * 1000) / 1000, y: Math.round(here.y * 1000) / 1000 };
  steps[steps.length - 1] = here;
  return done();
}

/** What cuts the line between two units, leaving out the terrain where one of them is. */
export function sightBlocker(battle: BattleView, rules: BattleRules, from: Point, to: Point, elements = elementsOf(battle, rules)): TerrainKind | undefined {
  return elements.find((element) =>
    effectsOf(element, rules.terrain).blocksSight && !contains(element, from) && !contains(element, to) && crosses(element, from, to))?.kind;
}

/** Cover that the terrain gives at a place against a shot: what is there, and what the line crosses beside it. */
export function coverAt(rules: BattleRules, elements: readonly MapElement[], at: Point, from: Point): (typeof COVERS)[number] {
  const distance = distanceBetween(from, at);
  const share = Math.min(1, rules.values.coverDistance / Math.max(distance, 1e-6));
  const near = { x: at.x + (from.x - at.x) * share, y: at.y + (from.y - at.y) * share };
  let best = 0;
  for (const element of elements) {
    const cover = COVERS.indexOf(effectsOf(element, rules.terrain).cover);
    if (cover > best && (contains(element, at) || crosses(element, at, near))) best = cover;
  }
  return COVERS[best]!;
}

/** Cover of a unit against a shot: that of the terrain, and of digging in. */
export function coverOf(battle: BattleView, rules: BattleRules, target: Placed, from: Point, at: Point = target.at): (typeof COVERS)[number] {
  const best = COVERS.indexOf(coverAt(rules, elementsOf(battle, rules), at, from));
  const dug = target.dugIn && best < COVERS.indexOf('heavy') ? best + 1 : best;
  return COVERS[dug]!;
}

export const isRaised = (battle: BattleView, point: Point) =>
  battle.map.elements.some((element) => element.kind === 'hill' && contains(element, point));

/** Side of a unit that a shot reaches, given by its diagonals, and the angle with that side: 0 is a straight impact. */
export function impactOn(target: Placed, from: Point, rules: BattleRules, at: Point = target.at): { facing: Facing; angle: number } {
  const { width, height } = sizeOf(target, rules);
  const { x, y } = toLocal({ ...at, width, height, angle: target.angle, id: '', kind: 'ruins' }, from);
  const isEnd = Math.abs(x) * height >= Math.abs(y) * width;
  const angle = (Math.atan2(...(isEnd ? [Math.abs(y), Math.abs(x)] : [Math.abs(x), Math.abs(y)]) as [number, number]) * 180) / Math.PI;
  return { facing: isEnd ? (x >= 0 ? 'front' : 'rear') : 'side', angle };
}

/** Where a unit may end: without the will or the order to attack, it cannot come closer to the enemies it sees. */
export function closerCheck(battle: BattleView, rules: BattleRules, unit: Placed): (to: Point) => boolean {
  if (!unit.shaken && unit.disorder < MAX_DISORDER) return () => true;
  const seen = battle.units.filter(isPlaced).filter((enemy) => enemy.side !== unit.side && !sightBlocker(battle, rules, unit.at, enemy.at));
  return (to) => seen.every((enemy) => distanceBetween(to, enemy.at) >= distanceBetween(unit.at, enemy.at) - 0.01);
}

/** Why a unit cannot move at a pace. */
export function paceProblem(rules: BattleRules, unit: BattleUnit, pace: Pace): ReasonKey | undefined {
  if (Object.values(profileOf(unit, rules).movement[pace]).every((speed) => speed === 0)) return 'immobile';
  return pace === 'dash' && isVehicle(unit, rules) && !unit.previousPace ? 'dashStart' : undefined;
}

/** Where a movement would end, or why it is not allowed. */
export function planMove(battle: BattleView, rules: BattleRules, unit: Placed, pace: Pace, path: Point[], angle?: number): Walk | Refusal {
  const problem = paceProblem(rules, unit, pace);
  if (problem) return { reason: problem };
  const result = walk(battle, rules, unit, pace, path);
  if (result.distance === 0) {
    return { reason: result.stoppedBy === 'impassable' ? 'impassable' : result.stoppedBy === 'enemy' ? 'occupied' : 'path' };
  }
  const last = result.steps[result.steps.length - 2] ?? unit.at;
  if (unitsUnder(battle, rules, unit, result.end, angle ?? bearing(last, result.end)).length > 0) return { reason: 'occupied' };
  if (!closerCheck(battle, rules, unit)(result.end)) return { reason: 'closer' };
  return result;
}
