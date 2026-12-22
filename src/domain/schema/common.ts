/**
 * Schema building blocks shared by every kind of catalogue entry.
 */
import { z } from 'zod';
import { FACTION_IDS } from './values.ts';

export const text = z.string().trim().min(1);
export const year = z.int();
export const nonNegative = z.number().min(0);
export const positiveInt = z.int().min(1);
export const countInt = z.int().min(0);

/** Target of a D6 check, as in "3+". */
export const d6Target = z.int().min(1).max(6);

export const factionId = z.enum(FACTION_IDS);

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date as YYYY-MM-DD');

export const meta = {
  id: text,
  name: text,
  faction: factionId,
  from: year,
  to: year,
  /** Date a person last validated the content. Required when there is historical data. */
  reviewedAt: isoDate.optional(),
  imageUrl: text.optional(),
};

export const source = {
  sourceUrl: z.url(),
  /** Sources of single values that the main source does not give, and known doubts about them. */
  sourceNotes: text.optional(),
};

/** A hand-written value that replaces a calculated one. It always needs a reason. */
export const override = <T extends z.ZodType>(value: T) => z.strictObject({ value, reason: text });
