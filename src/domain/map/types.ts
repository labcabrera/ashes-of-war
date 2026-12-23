/**
 * Maps where battles are played. Every distance is in inches, from the top left corner of the table.
 */
export const MOVEMENT_CLASSES = ['road', 'crossCountry', 'rough', 'impassable'] as const;
export const COVERS = ['none', 'light', 'heavy', 'fortified'] as const;

export interface TerrainEffects {
  movement: (typeof MOVEMENT_CLASSES)[number];
  cover: (typeof COVERS)[number];
  blocksSight: boolean;
}

export const LINE_KINDS = ['road', 'river'] as const;
export const AREA_KINDS = ['woods', 'building', 'ruins', 'hill', 'wall', 'trench', 'crater', 'bridge'] as const;
export const TERRAIN_KINDS = [...AREA_KINDS, ...LINE_KINDS] as const;
export type LineKind = (typeof LINE_KINDS)[number];
export type AreaKind = (typeof AREA_KINDS)[number];
export type TerrainKind = (typeof TERRAIN_KINDS)[number];

/** Effects of each kind, from src/data/terrain.json. */
export type TerrainRules = Record<TerrainKind, TerrainEffects>;

/** The areas that are not here are rectangles. */
export const ELLIPSES: readonly TerrainKind[] = ['woods', 'hill', 'crater'];

export interface Point {
  x: number;
  y: number;
}

interface BaseElement {
  id: string;
  /** Only what differs from its kind, so that a correction of the rules reaches every map. */
  effects?: Partial<TerrainEffects>;
}

export interface AreaElement extends BaseElement, Point {
  kind: AreaKind;
  /** The position is that of the centre. */
  width: number;
  height: number;
  /** Degrees, clockwise. */
  angle: number;
}

export interface LineElement extends BaseElement {
  kind: LineKind;
  points: Point[];
  width: number;
}

export type MapElement = AreaElement | LineElement;

/** The position is that of the top left corner. */
export interface Zone extends Point {
  width: number;
  height: number;
}

export interface BattleMap {
  id: string;
  name: string;
  width: number;
  height: number;
  /** In drawing order: the last one is at the front. */
  elements: MapElement[];
  zones: [Zone, Zone];
  savedAt: string;
}

export const LIMITS = {
  side: { min: 24, max: 120 },
  zone: 6,
  element: { min: 0.5, max: 120 },
  lineWidth: { min: 1, max: 24 },
  points: 50,
  elements: 300,
  name: 80,
} as const;

export const isLine = (element: MapElement): element is LineElement => 'points' in element;
