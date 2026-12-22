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

function distanceToSegment(point: Point, from: Point, to: Point): number {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const squared = dx * dx + dy * dy;
  const along = squared === 0 ? 0 : ((point.x - from.x) * dx + (point.y - from.y) * dy) / squared;
  const nearest = Math.min(1, Math.max(0, along));
  return Math.hypot(point.x - from.x - nearest * dx, point.y - from.y - nearest * dy);
}

export function contains(element: MapElement, point: Point): boolean {
  if (isLine(element)) {
    return element.points.some((to, index) => {
      const from = element.points[index - 1];
      return from !== undefined && distanceToSegment(point, from, to) <= element.width / 2;
    });
  }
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
