/**
 * Changes of a map. Each one returns another map, always inside the limits, and the same one when nothing changes.
 */
import { v4 as uuidv4 } from 'uuid';
import { centreOf } from './geometry.ts';
import {
  isLine,
  LIMITS,
  LINE_KINDS,
  type AreaElement,
  type AreaKind,
  type BattleMap,
  type LineKind,
  type MapElement,
  type Point,
  type TerrainEffects,
  type TerrainKind,
  type TerrainRules,
  type Zone,
} from './types.ts';

type Size = Pick<BattleMap, 'width' | 'height'>;
type Range = Readonly<{ min: number; max: number }>;

export const DEFAULT_SIZE: Size = { width: 72, height: 48 };

/** Sizes of the usual terrain for miniatures of 15 mm (1:100). */
const AREA_SIZES: Record<AreaKind, Size> = {
  woods: { width: 7, height: 5 },
  building: { width: 3, height: 2.5 },
  ruins: { width: 3, height: 2.5 },
  hill: { width: 12, height: 8 },
  wall: { width: 6, height: 0.5 },
  trench: { width: 7, height: 1.5 },
  crater: { width: 2, height: 2 },
  bridge: { width: 7, height: 2.5 },
};
const LINE_WIDTHS: Record<LineKind, number> = { road: 2, river: 4 };
/** From end to end of a new road or river. */
const LINE_LENGTH = 24;

/** Hundredths of an inch are enough, and they keep the files short. */
const tidy = (value: number) => Math.round(value * 100) / 100;
const within = (value: number, { min, max }: Range) => tidy(Math.min(max, Math.max(min, value)));
const onTable = ({ x, y }: Point, { width, height }: Size): Point => ({
  x: within(x, { min: 0, max: width }),
  y: within(y, { min: 0, max: height }),
});

const isLineKind = (kind: TerrainKind): kind is LineKind => (LINE_KINDS as readonly string[]).includes(kind);

function zoneOnTable({ x, y, width, height }: Zone, table: Size): Zone {
  const size = {
    width: within(width, { min: LIMITS.zone, max: table.width }),
    height: within(height, { min: LIMITS.zone, max: table.height }),
  };
  return {
    x: within(x, { min: 0, max: table.width - size.width }),
    y: within(y, { min: 0, max: table.height - size.height }),
    ...size,
  };
}

/** Moves an element, whose centre stays on the table. */
function shift<T extends MapElement>(element: T, delta: Point, table: Size): T {
  const centre = centreOf(element);
  const target = onTable({ x: centre.x + delta.x, y: centre.y + delta.y }, table);
  if (!isLine(element)) return { ...element, ...target };
  const move = ({ x, y }: Point) => ({ x: tidy(x + target.x - centre.x), y: tidy(y + target.y - centre.y) });
  return { ...element, points: element.points.map(move) };
}

/** A zone along each long edge, 12 inches deep. */
function defaultZones({ width, height }: Size): [Zone, Zone] {
  if (height > width) {
    const zone = { x: 0, y: 0, width: Math.min(12, width / 2), height };
    return [zone, { ...zone, x: width - zone.width }];
  }
  const zone = { x: 0, y: 0, width, height: Math.min(12, height / 2) };
  return [zone, { ...zone, y: height - zone.height }];
}

export const nameOf = (name: string) => name.trim().slice(0, LIMITS.name);

export function createMap({ name, width, height }: Size & { name: string }): BattleMap {
  const size = { width: within(width, LIMITS.side), height: within(height, LIMITS.side) };
  return { id: uuidv4(), name: nameOf(name), ...size, elements: [], zones: defaultZones(size), savedAt: new Date().toISOString() };
}

export const copyMap = (map: Omit<BattleMap, 'name' | 'savedAt'>, name: string): BattleMap => ({
  id: uuidv4(),
  name: nameOf(name),
  width: map.width,
  height: map.height,
  elements: map.elements,
  zones: map.zones,
  savedAt: new Date().toISOString(),
});

export function changeSettings(map: BattleMap, changes: Partial<Size & { name: string }>): BattleMap {
  const size = {
    width: within(changes.width ?? map.width, LIMITS.side),
    height: within(changes.height ?? map.height, LIMITS.side),
  };
  return {
    ...map,
    ...size,
    name: nameOf(changes.name ?? map.name) || map.name,
    elements: map.elements.map((element) => shift(element, { x: 0, y: 0 }, size)),
    zones: [zoneOnTable(map.zones[0], size), zoneOnTable(map.zones[1], size)],
  };
}

export function setZone(map: BattleMap, index: 0 | 1, changes: Partial<Zone>): BattleMap {
  const zones: BattleMap['zones'] = [...map.zones];
  zones[index] = zoneOnTable({ ...zones[index], ...changes }, map);
  return { ...map, zones };
}

export function addElement(map: BattleMap, kind: TerrainKind, at: Point, id: string = uuidv4()): BattleMap {
  if (map.elements.length >= LIMITS.elements) return map;
  const { x, y } = onTable(at, map);
  const element: MapElement = isLineKind(kind)
    ? { id, kind, width: LINE_WIDTHS[kind], points: [onTable({ x: x - LINE_LENGTH / 2, y }, map), onTable({ x: x + LINE_LENGTH / 2, y }, map)] }
    : { id, kind, x, y, ...AREA_SIZES[kind], angle: 0 };
  return { ...map, elements: [...map.elements, element] };
}

const change = (map: BattleMap, id: string, apply: (element: MapElement) => MapElement): BattleMap => ({
  ...map,
  elements: map.elements.map((element) => (element.id === id ? apply(element) : element)),
});

export const moveElement = (map: BattleMap, id: string, delta: Point): BattleMap =>
  change(map, id, (element) => shift(element, delta, map));

/** Position, size and angle of an area, or width of a line. */
export function updateElement(map: BattleMap, id: string, changes: Partial<Omit<AreaElement, 'id' | 'kind' | 'effects'>>): BattleMap {
  return change(map, id, (element) => {
    if (isLine(element)) return { ...element, width: within(changes.width ?? element.width, LIMITS.lineWidth) };
    const { x, y, width, height, angle } = { ...element, ...changes };
    return {
      ...element,
      ...onTable({ x, y }, map),
      width: within(width, LIMITS.element),
      height: within(height, LIMITS.element),
      angle: ((Math.round(angle) % 360) + 360) % 360,
    };
  });
}

const changePoints = (map: BattleMap, id: string, apply: (points: Point[]) => Point[]): BattleMap =>
  change(map, id, (element) => (isLine(element) ? { ...element, points: apply(element.points) } : element));

export const movePoint = (map: BattleMap, id: string, index: number, to: Point): BattleMap =>
  changePoints(map, id, (points) => points.map((point, i) => (i === index ? onTable(to, map) : point)));

/** Adds a point halfway to the next one. */
export const addPoint = (map: BattleMap, id: string, index: number): BattleMap =>
  changePoints(map, id, (points) => {
    const [from, to] = [points[index], points[index + 1]];
    if (!from || !to || points.length >= LIMITS.points) return points;
    const middle = { x: tidy((from.x + to.x) / 2), y: tidy((from.y + to.y) / 2) };
    return [...points.slice(0, index + 1), middle, ...points.slice(index + 1)];
  });

export const deletePoint = (map: BattleMap, id: string, index: number): BattleMap =>
  changePoints(map, id, (points) => (points.length > 2 ? points.filter((_, i) => i !== index) : points));

/** Keeps only what differs from the kind. Without changes, returns to the original effects. */
export function setEffects(map: BattleMap, id: string, changes: Partial<TerrainEffects> | undefined, rules: TerrainRules): BattleMap {
  return change(map, id, ({ effects, ...element }) => {
    if (!changes) return element;
    const original = rules[element.kind];
    const own = Object.fromEntries(
      Object.entries({ ...effects, ...changes }).filter(([key, value]) => value !== original[key as keyof TerrainEffects]),
    ) as Partial<TerrainEffects>;
    return Object.keys(own).length > 0 ? { ...element, effects: own } : element;
  });
}

/** The copy is placed beside the original one, at the front. */
export function duplicateElement(map: BattleMap, id: string, newId: string = uuidv4()): BattleMap {
  const element = map.elements.find((candidate) => candidate.id === id);
  if (!element || map.elements.length >= LIMITS.elements) return map;
  return { ...map, elements: [...map.elements, shift({ ...element, id: newId }, { x: 2, y: 2 }, map)] };
}

export const deleteElement = (map: BattleMap, id: string): BattleMap => ({
  ...map,
  elements: map.elements.filter((element) => element.id !== id),
});

export type OrderChange = 'front' | 'forward' | 'backward' | 'back';

export function reorderElement(map: BattleMap, id: string, to: OrderChange): BattleMap {
  const from = map.elements.findIndex((element) => element.id === id);
  const element = map.elements[from];
  if (!element) return map;
  const last = map.elements.length - 1;
  const target = { front: last, forward: Math.min(last, from + 1), backward: Math.max(0, from - 1), back: 0 }[to];
  if (target === from) return map;
  const elements = map.elements.filter((candidate) => candidate !== element);
  elements.splice(target, 0, element);
  return { ...map, elements };
}
