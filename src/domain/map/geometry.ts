/**
 * Where the elements of a map are, and what terrain there is at a point.
 */
import {
  COVERS,
  ELLIPSES,
  isLine,
  type AreaElement,
  type BattleMap,
  type MapElement,
  type Point,
  type TerrainEffects,
  type TerrainRules,
  type Zone,
} from './types.ts';

export const OPEN_GROUND: TerrainEffects = { movement: 'crossCountry', cover: 'none', blocksSight: false };

export const effectsOf = ({ kind, effects }: MapElement, rules: TerrainRules): TerrainEffects => ({ ...rules[kind], ...effects });

export function rotate({ x, y }: Point, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** A point of the table as seen from an area: from its centre and without its angle. */
export const toLocal = (area: AreaElement, { x, y }: Point): Point => rotate({ x: x - area.x, y: y - area.y }, -area.angle);

function squaredDistanceToSegment(point: Point, from: Point, to: Point): number {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const squared = dx * dx + dy * dy;
  const along = squared === 0 ? 0 : ((point.x - from.x) * dx + (point.y - from.y) * dy) / squared;
  const nearest = Math.min(1, Math.max(0, along));
  return (point.x - from.x - nearest * dx) ** 2 + (point.y - from.y - nearest * dy) ** 2;
}

const distanceToSegment = (point: Point, from: Point, to: Point): number => Math.sqrt(squaredDistanceToSegment(point, from, to));

/** Out of the circle around an area, there is no need to look closer. This is asked very often. */
const isFar = ({ width, height }: AreaElement, squaredDistance: number): boolean => 4 * squaredDistance > (width * width + height * height) * 1.0001;

export function contains(element: MapElement, point: Point): boolean {
  if (isLine(element)) {
    return element.points.some((to, index) => {
      const from = element.points[index - 1];
      return from !== undefined && distanceToSegment(point, from, to) <= element.width / 2;
    });
  }
  if (isFar(element, (point.x - element.x) ** 2 + (point.y - element.y) ** 2)) return false;
  const { x, y } = toLocal(element, point);
  const [across, down] = [(2 * x) / element.width, (2 * y) / element.height];
  return ELLIPSES.includes(element.kind) ? across * across + down * down <= 1 : Math.abs(across) <= 1 && Math.abs(down) <= 1;
}

/** The front element decides the movement. The best cover counts, and any of them can block sight. */
export function terrainAt(map: Pick<BattleMap, 'elements'>, point: Point, rules: TerrainRules): TerrainEffects {
  return map.elements
    .filter((element) => contains(element, point))
    .map((element) => effectsOf(element, rules))
    .reduce(
      (below, { movement, cover, blocksSight }) => ({
        movement,
        cover: COVERS.indexOf(cover) > COVERS.indexOf(below.cover) ? cover : below.cover,
        blocksSight: below.blocksSight || blocksSight,
      }),
      OPEN_GROUND,
    );
}

export function centreOf(element: MapElement): Point {
  if (!isLine(element)) return { x: element.x, y: element.y };
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  return { x: middle(element.points.map(({ x }) => x)), y: middle(element.points.map(({ y }) => y)) };
}

export const overlap = (a: Zone, b: Zone): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  const side = (from: Point, to: Point, { x, y }: Point) => Math.sign((to.x - from.x) * (y - from.y) - (to.y - from.y) * (x - from.x));
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
}

/** Whether a straight line between two points touches an element. */
export function crosses(element: MapElement, from: Point, to: Point): boolean {
  if (isLine(element)) {
    return element.points.some((end, index) => {
      const start = element.points[index - 1];
      if (!start) return false;
      const gap = Math.min(
        distanceToSegment(from, start, end), distanceToSegment(to, start, end),
        distanceToSegment(start, from, to), distanceToSegment(end, from, to),
      );
      return gap <= element.width / 2 || segmentsCross(from, to, start, end);
    });
  }
  if (isFar(element, squaredDistanceToSegment(element, from, to))) return false;
  // The element becomes a circle or a square of radius 1 around the origin.
  const scaled = (point: Point) => {
    const { x, y } = toLocal(element, point);
    return { x: (2 * x) / element.width, y: (2 * y) / element.height };
  };
  const [a, b] = [scaled(from), scaled(to)];
  if (ELLIPSES.includes(element.kind)) return distanceToSegment({ x: 0, y: 0 }, a, b) <= 1;
  let [enter, leave] = [0, 1];
  for (const axis of ['x', 'y'] as const) {
    const change = b[axis] - a[axis];
    if (change === 0) {
      if (Math.abs(a[axis]) > 1) return false;
      continue;
    }
    const limits = [(-1 - a[axis]) / change, (1 - a[axis]) / change];
    enter = Math.max(enter, Math.min(...limits));
    leave = Math.min(leave, Math.max(...limits));
  }
  return enter <= leave;
}
