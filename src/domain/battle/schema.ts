/**
 * Schemas of the values of the battle and of the battles that are kept.
 */
import { z } from 'zod';
import { mapSchema } from '../map/schema.ts';
import { COVERS, MOVEMENT_CLASSES } from '../map/types.ts';
import { COMMAND_POSTS } from '../schema/organisation.ts';
import { PACES } from '../types.ts';
import { LEVELS } from './opponent/types.ts';
import { ACTIONS, MAX_DISORDER, PHASES, UNIT_STATUSES, type Battle, type BattleEvent, type BattleValues } from './types.ts';

const count = z.int().min(0);
const positive = z.number().positive();
const size = z.strictObject({ width: positive, height: positive });
const penalty = z.int().max(0);
const d6 = z.int().min(2).max(6);

export const battleValuesSchema: z.ZodType<BattleValues & { status: 'draft' | 'reviewed' }> = z.strictObject({
  status: z.enum(['draft', 'reviewed']),
  turns: z.int().min(1),
  turnOptions: z.array(z.int().min(1)).min(1),
  objectives: z.strictObject({ range: positive, command: count, hold: count, contest: count }),
  destroyed: z.strictObject({
    low: z.strictObject({ upTo: positive, points: count }), medium: z.strictObject({ upTo: positive, points: count }), high: z.strictObject({ points: count }),
  }),
  drawShare: z.number().min(0).max(1),
  cover: z.strictObject({ none: penalty, light: penalty, heavy: penalty, fortified: penalty }),
  coverDistance: positive,
  pace: z.strictObject({ tactical: penalty, cruise: penalty }),
  exposed: count,
  open: z.strictObject({ infantry: count, machineGun: count }),
  automaticIgnoresCover: count,
  naturalOneDisorder: z.int().min(1),
  casualtyDisorder: count.max(MAX_DISORDER),
  save: z.strictObject({ light: d6, heavy: d6, fortified: d6, explosive: count, closeRange: z.number().min(0) }),
  fullFire: penalty,
  raised: count,
  aim: count,
  smoke: z.strictObject({ light: penalty, heavy: penalty }),
  watch: penalty,
  disorder: z.array(penalty).length(MAX_DISORDER + 1),
  dashDisorder: count,
  frontArc: positive.max(360),
  maxMargin: count,
  angles: z.array(z.strictObject({ upTo: positive.max(90), modifier: penalty })).min(1),
  damage: z.strictObject({
    superficial: z.strictObject({ upTo: count, hitPoints: count, disorder: count }),
    normal: z.strictObject({ upTo: count, bonus: count, disorder: count }),
    critical: z.strictObject({ bonus: count, disorder: count }),
  }),
  penetrationDie: z.int(),
  recoveryPoints: z.int().min(1),
  commandRecovery: count,
  commandRange: z.strictObject({ normal: positive, radio: positive }),
  moraleDistance: positive,
  jamFailures: z.int().min(1),
  machineGun: z.strictObject({ shots: z.int().min(1), range: positive }),
  wreck: z.strictObject({ movement: z.enum(MOVEMENT_CLASSES), cover: z.enum(COVERS), blocksSight: z.boolean() }),
  sizes: z.strictObject({ infantry: size, vehicle: size }),
});

const share = z.number().min(-1).max(1);
export const objectiveLayoutsSchema = z.strictObject({
  status: z.enum(['draft', 'reviewed']),
  layouts: z.array(z.strictObject({ id: z.string().min(1), objectives: z.array(z.strictObject({ along: share, across: share })).min(1) })).min(1),
});

const side = z.union([z.literal(0), z.literal(1)]);
const point = z.object({ x: z.number(), y: z.number() });
const unit = z.object({
  id: z.string(),
  unitId: z.string(),
  side,
  number: count.optional(),
  command: z.enum(COMMAND_POSTS).optional(),
  status: z.enum(UNIT_STATUSES),
  at: point.optional(),
  angle: z.number(),
  hitPoints: count,
  casualties: count,
  disorder: count.max(MAX_DISORDER),
  shaken: z.boolean(),
  bloodied: z.boolean(),
  alarmed: z.boolean(),
  pace: z.enum(PACES).optional(),
  previousPace: z.enum(PACES).optional(),
  failedRecovery: count,
  action: z.enum(ACTIONS).optional(),
  aimTurn: count.optional(),
  watching: z.boolean(),
  dugIn: z.boolean(),
  fired: z.array(count),
  fire: z.enum(['main', 'crew', 'full']).optional(),
  turret: z.object({ end: z.enum(['front', 'rear']), angle: z.number() }).optional(),
  used: z.record(z.string(), count),
  jammed: z.record(z.string(), count),
});
const computer = z.object({ level: z.enum(LEVELS), isAway: z.boolean().optional() });
const force = z.object({ name: z.string(), player: z.string().optional(), computer: computer.optional(), cost: z.number() });

/** Events are only shown, so only what tells them apart is checked. */
const event = z.looseObject({ type: z.string() }) as unknown as z.ZodType<BattleEvent>;

export const battleSchema: z.ZodType<Battle> = z.object({
  id: z.string().min(1),
  map: mapSchema,
  forces: z.tuple([force, force]),
  units: z.array(unit),
  first: side,
  active: side,
  objectives: z.array(point.extend({ id: z.string() })).optional(),
  held: z.array(side.nullable()).optional(),
  turns: z.int().min(1).optional(),
  phase: z.enum(PHASES),
  playerTurn: count,
  dice: z.int().min(0),
  deploying: z.string().optional(),
  reaction: z.object({ target: z.string(), watchers: z.array(z.object({ unit: z.string(), at: point })) }).optional(),
  log: z.array(event),
  result: z.object({ points: z.tuple([z.number(), z.number()]).optional(), destroyed: z.tuple([z.number(), z.number()]), winner: side.optional(), conceded: side.optional() }).optional(),
  rulesetVersion: z.string(),
  savedAt: z.string(),
});
