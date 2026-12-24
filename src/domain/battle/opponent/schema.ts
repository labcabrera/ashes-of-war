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
  plan: z.strictObject({ places: z.int().min(2), answers: z.int().min(1), answer: weight, next: weight, danger: weight, guess: weight, position: weight }).optional(),
});

export const opponentSchema: z.ZodType<{ status: 'draft' | 'reviewed'; levels: Record<Level, Weights> }> = z.strictObject({
  status: z.enum(['draft', 'reviewed']),
  levels: z.strictObject(Object.fromEntries(LEVELS.map((level) => [level, weights])) as Record<Level, typeof weights>),
});
