/**
 * Schema of how each level weighs things.
 */
import { z } from 'zod';
import { LEVELS, type Level, type Weights } from './types.ts';

const weight = z.number().min(0);
const share = z.number().min(0).max(1);

const weights: z.ZodType<Weights> = z.strictObject({
  organisation: share,
  finish: share,
  nextShot: weight,
  threat: weight,
  closer: z.strictObject({ assault: weight, support: weight, command: weight }),
  cover: weight,
  command: weight,
  crowding: weight,
  move: weight,
  watch: share,
  aim: share,
  scarce: share,
  posture: share,
  precision: share,
  objective: weight,
  plan: z.strictObject({ places: z.int().min(2), position: weight, hurry: weight, near: weight, stakes: share, zone: weight, shots: share, keep: share, later: share, arrive: share, effort: weight, wear: weight, worn: share, range: weight, focus: weight, shaken: share, trust: share }).optional(),
});

export const opponentSchema: z.ZodType<{ status: 'draft' | 'reviewed'; levels: Record<Level, Weights> }> = z.strictObject({
  status: z.enum(['draft', 'reviewed']),
  levels: z.strictObject(Object.fromEntries(LEVELS.map((level) => [level, weights])) as Record<Level, typeof weights>),
});
