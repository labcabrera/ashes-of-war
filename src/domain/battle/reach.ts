/**
 * Everywhere a unit can go with a movement, and the way there. It goes round what stops it and takes the ground that
 * costs less. The rules are still those of `walk`: this only looks for paths.
 */
import { centreOf, terrainAt } from '../map/geometry.ts';
import { isLine, MOVEMENT_CLASSES, type MapElement, type Point, type TerrainEffects } from '../map/types.ts';
import type { Pace } from '../types.ts';
import { bearing, closerCheck, collisionAlong, distanceBetween, elementsOf, isPlaced, planMove, profileOf, type Placed } from './field.ts';
import { isRefusal, type BattleRules, type BattleView } from './types.ts';

/** Inches between the points that are tried. */
export const REACH_STEP = 0.5;
/** Inches between the places where the ground is looked at. */
const SAMPLE = 0.25;
/** Shorter movements than this are not worth it. */
const SHORTEST = 0.5;
/** Units farther away never overlap. */
const NEAR = 3;
const BUCKETS = 500;

export interface Reach {
  /** Points of the grid on each axis. */
  columns: number;
  rows: number;
  /** Share of the movement that is used to get to each point, over 1 when it is too far. */
  used: Float64Array;
  /** Whether the unit is allowed to end at a point, given its state. */
  mayEnd: (point: Point) => boolean;
  /** Points to go through to a place, or nothing when it cannot be reached. */
  routeTo: (place: Point) => Point[] | undefined;
  /** The way to the farthest place where it can end, in a straight line to another one. */
  towards: (place: Point) => Point[] | undefined;
}

type MovementClass = TerrainEffects['movement'];

interface Ground {
  at: (point: Point) => MovementClass;
  /** Kind of ground of a square of a sample, as its place in `MOVEMENT_CLASSES`. It is impassable when any of its corners is. */
  square: (column: number, row: number) => number;
}

function readGround(elements: MapElement[], { width, height }: BattleView['map'], rules: BattleRules): Ground {
  // A circle around each element saves most of the checks.
  const circles = elements.map((element) => {
    const centre = centreOf(element);
    const radius = isLine(element)
      ? Math.max(...element.points.map((point) => distanceBetween(point, centre))) + element.width / 2
      : Math.hypot(element.width, element.height) / 2;
    return { element, centre, squaredRadius: radius * radius * 1.0001 };
  });
  const at = (point: Point) => {
    const near = circles.filter(({ centre: { x, y }, squaredRadius }) => (x - point.x) ** 2 + (y - point.y) ** 2 <= squaredRadius).map(({ element }) => element);
    return terrainAt({ elements: near }, point, rules.terrain).movement;
  };
  const across = Math.ceil(width / SAMPLE) + 2;
  const UNKNOWN = 255;
  /** Remembers a value for each place of a grid of samples. */
  const remember = (read: (column: number, row: number) => number) => {
    const values = new Uint8Array(across * (Math.ceil(height / SAMPLE) + 2)).fill(UNKNOWN);
    return (column: number, row: number) => {
      const index = row * across + column;
      if (values[index] === UNKNOWN) values[index] = read(column, row);
      return values[index]!;
    };
  };
  const impassable = MOVEMENT_CLASSES.indexOf('impassable');
  const corner = remember((column, row) => MOVEMENT_CLASSES.indexOf(at({ x: column * SAMPLE, y: row * SAMPLE })));
  const square = remember((column, row) => {
    const isClear = [corner(column, row), corner(column + 1, row), corner(column, row + 1), corner(column + 1, row + 1)].every((kind) => kind !== impassable);
    return isClear ? MOVEMENT_CLASSES.indexOf(at({ x: (column + 0.5) * SAMPLE, y: (row + 0.5) * SAMPLE })) : impassable;
  });
  return { at, square };
}

/** The ground is the same for every unit until a vehicle is destroyed, so the last one is kept. */
let lastGround: { elements: MapElement[]; map: BattleView['map']; rules: BattleRules; ground: Ground } | undefined;
function groundOf(battle: BattleView, rules: BattleRules): Ground {
  const elements = elementsOf(battle, rules);
  const isSame = lastGround?.map === battle.map && lastGround.rules === rules && JSON.stringify(lastGround.elements) === JSON.stringify(elements);
  if (!isSame) lastGround = { elements, map: battle.map, rules, ground: readGround(elements, battle.map, rules) };
  return lastGround!.ground;
}

export function reachOf(battle: BattleView, rules: BattleRules, unit: Placed, pace: Pace): Reach {
  const { width, height } = battle.map;
  const speeds = profileOf(unit, rules).movement[pace];
  const columns = Math.floor(width / REACH_STEP) + 1;
  const rows = Math.floor(height / REACH_STEP) + 1;

  const ground = groundOf(battle, rules);
  const speedOf = (kind: MovementClass) => (kind === 'impassable' ? 0 : speeds[kind]);
  /** Speed for each kind of ground, in the order of the squares. */
  const speedBy = MOVEMENT_CLASSES.map(speedOf);

  /** Speed at a place. It keeps a little away from what cannot be crossed, except where the unit already is. */
  function speedNear(x: number, y: number): number {
    if ((x - unit.at.x) ** 2 + (y - unit.at.y) ** 2 < 4 * SAMPLE * SAMPLE) return speedOf(ground.at({ x, y }));
    return speedBy[ground.square(Math.floor(x / SAMPLE), Math.floor(y / SAMPLE))]!;
  }

  const enemies = battle.units.filter((other) => isPlaced(other) && other.side !== unit.side) as Placed[];

  /** Share of the movement that a straight line uses. */
  function costOf(from: Point, to: Point): number {
    const length = distanceBetween(from, to);
    if (length === 0) return 0;
    const parts = Math.ceil(length / SAMPLE);
    const [dx, dy] = [(to.x - from.x) / parts, (to.y - from.y) / parts];
    const [left, right] = [Math.min(from.x, to.x) - NEAR, Math.max(from.x, to.x) + NEAR];
    const [top, bottom] = [Math.min(from.y, to.y) - NEAR, Math.max(from.y, to.y) + NEAR];
    const beside = enemies.filter(({ at }) => at.x > left && at.x < right && at.y > top && at.y < bottom);
    let isOver: ((at: Point) => boolean) | undefined;
    let cost = 0;
    for (let part = 0; part < parts; part += 1) {
      const speed = speedNear(from.x + dx * (part + 0.5), from.y + dy * (part + 0.5));
      if (speed === 0) return Infinity;
      cost += length / parts / speed;
      const [x, y] = [from.x + dx * (part + 1), from.y + dy * (part + 1)];
      const isNear = beside.some(({ at }) => Math.abs(at.x - x) < NEAR && Math.abs(at.y - y) < NEAR);
      if (isNear && (isOver ??= collisionAlong(rules, unit, bearing(from, to), beside))({ x, y })) return Infinity;
    }
    return cost;
  }

  const used = new Float64Array(columns * rows).fill(Infinity);
  /** Where the last straight line to each point starts: another point, or -1 for the place of the unit. */
  const origin = new Int32Array(columns * rows).fill(-1);
  const pointAt = (index: number): Point =>
    index < 0 ? unit.at : { x: (index % columns) * REACH_STEP, y: Math.floor(index / columns) * REACH_STEP };
  const usedAt = (index: number) => (index < 0 ? 0 : used[index]!);

  function around({ x, y }: Point): number[] {
    const [column, row] = [Math.round(x / REACH_STEP), Math.round(y / REACH_STEP)];
    const found: number[] = [];
    for (let j = Math.max(0, row - 1); j <= Math.min(rows - 1, row + 1); j += 1) {
      for (let i = Math.max(0, column - 1); i <= Math.min(columns - 1, column + 1); i += 1) found.push(j * columns + i);
    }
    return found;
  }

  /** Points still to be followed, by what they use: the cheapest ones go first. */
  const queue: number[][] = Array.from({ length: BUCKETS + 1 }, () => []);
  const fastest = Math.max(...Object.values(speeds));
  function improve(index: number, from: number) {
    // Most lines need not be followed: they are already known, or too long even on the best ground.
    const least = usedAt(from) + distanceBetween(pointAt(from), pointAt(index)) / fastest;
    if (least >= used[index]! - 1e-9 || (origin[index] === from && used[index]! < Infinity)) return;
    const cost = usedAt(from) + costOf(pointAt(from), pointAt(index));
    if (cost >= used[index]! - 1e-9) return;
    used[index] = cost;
    origin[index] = from;
    if (cost <= 1) queue[Math.floor(cost * BUCKETS)]!.push(index);
  }
  for (const index of around(unit.at)) improve(index, -1);
  for (const bucket of queue) {
    // More points can be added to it meanwhile.
    for (const index of bucket) {
      for (const next of around(pointAt(index))) {
        if (used[next]! <= used[index]!) continue;
        // Straight from the last turn when possible, so that paths have few of them.
        improve(next, origin[index]!);
        improve(next, index);
      }
    }
  }

  function pointsTo(index: number): Point[] {
    const points: Point[] = [];
    for (let at = index; at >= 0; at = origin[at]!) points.unshift(pointAt(at));
    return points;
  }

  function routeTo(place: Point): Point[] | undefined {
    if (place.x >= 0 && place.y >= 0 && place.x <= width && place.y <= height) {
      const near = around(place).filter((index) => used[index]! <= 1);
      let best = { cost: 1, from: undefined as number | undefined };
      for (const from of new Set([...near.map((index) => origin[index]!), ...near])) {
        const cost = usedAt(from) + costOf(pointAt(from), place);
        // The first ones make fewer turns.
        if (cost < best.cost - (best.from === undefined ? 0 : 0.005)) best = { cost, from };
      }
      if (best.from !== undefined) return [...pointsTo(best.from), place];
    }
    return undefined;
  }

  function towards(place: Point): Point[] | undefined {
    const length = distanceBetween(unit.at, place);
    const routeAt = (distance: number) => {
      const share = distance / length;
      const target = { x: unit.at.x + (place.x - unit.at.x) * share, y: unit.at.y + (place.y - unit.at.y) * share };
      const route = routeTo(target);
      const plan = route && planMove(battle, rules, unit, pace, route);
      return plan && !isRefusal(plan) && distanceBetween(plan.end, target) < SAMPLE ? route : undefined;
    };
    for (let distance = length; distance >= SHORTEST; distance -= SAMPLE) {
      let route = routeAt(distance);
      if (!route) continue;
      // The edge is somewhere between this place and the one before.
      for (let [near, step] = [distance, SAMPLE / 2]; distance < length && step > 0.02; step /= 2) {
        const farther = routeAt(near + step);
        if (!farther) continue;
        route = farther;
        near += step;
      }
      return route;
    }
    return undefined;
  }

  return { columns, rows, used, routeTo, towards, mayEnd: closerCheck(battle, rules, unit) };
}
