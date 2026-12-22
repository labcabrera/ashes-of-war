/**
 * Schema of the maps. Files come from other people, so everything has a limit.
 */
import { z } from 'zod';
import { AREA_KINDS, COVERS, LIMITS, LINE_KINDS, MOVEMENT_CLASSES, TERRAIN_KINDS, type BattleMap, type TerrainRules } from './types.ts';

const between = ({ min, max }: { min: number; max: number }) => z.number().min(min).max(max);
/** Part of a line can be outside the table. */
const coordinate = between({ min: -LIMITS.side.max, max: 2 * LIMITS.side.max });
const point = z.object({ x: coordinate, y: coordinate });

const effects = z.object({
  movement: z.enum(MOVEMENT_CLASSES),
  cover: z.enum(COVERS),
  blocksSight: z.boolean(),
});
export const terrainRulesSchema: z.ZodType<TerrainRules> = z.record(z.enum(TERRAIN_KINDS), effects);

const base = { id: z.string().min(1).max(100), effects: effects.partial().optional() };
const area = z.object({
  ...base,
  kind: z.enum(AREA_KINDS),
  x: between({ min: 0, max: LIMITS.side.max }),
  y: between({ min: 0, max: LIMITS.side.max }),
  width: between(LIMITS.element),
  height: between(LIMITS.element),
  angle: z.int().min(0).max(359),
});
const line = z.object({
  ...base,
  kind: z.enum(LINE_KINDS),
  points: z.array(point).min(2).max(LIMITS.points),
  width: between(LIMITS.lineWidth),
});
const zone = z.object({
  x: between({ min: 0, max: LIMITS.side.max }),
  y: between({ min: 0, max: LIMITS.side.max }),
  width: between({ min: LIMITS.zone, max: LIMITS.side.max }),
  height: between({ min: LIMITS.zone, max: LIMITS.side.max }),
});

/** Unknown fields are left out. */
export const mapSchema: z.ZodType<BattleMap> = z
  .object({
    id: z.string().min(1).max(100),
    name: z.string().trim().min(1).max(LIMITS.name),
    width: between(LIMITS.side),
    height: between(LIMITS.side),
    elements: z.array(z.union([area, line])).max(LIMITS.elements),
    zones: z.tuple([zone, zone]),
    savedAt: z.string(),
  })
  .refine(({ elements }) => new Set(elements.map(({ id }) => id)).size === elements.length, 'must have elements with unique ids')
  .refine(
    ({ width, height, elements }) => elements.every((element) => 'points' in element || (element.x <= width && element.y <= height)),
    'must have its elements on the table',
  )
  .refine(
    ({ width, height, zones }) => zones.every((area) => area.x + area.width <= width && area.y + area.height <= height),
    'must have its zones on the table',
  );
