/**
 * Schema of company types. Their texts are in the translation files, under `companies.catalogue`.
 */
import { z } from 'zod';
import { countInt, factionId, positiveInt, text } from './common.ts';
import { UNIT_ROLES, UNIT_TYPES } from './values.ts';

/** A unit must have one of the roles and one of the types, if given. Exceptions go by unit id. */
const accepts = z
  .strictObject({
    roles: z.array(z.enum(UNIT_ROLES)).min(1).optional(),
    types: z.array(z.enum(UNIT_TYPES)).min(1).optional(),
    include: z.array(text).min(1).optional(),
    exclude: z.array(text).min(1).optional(),
  })
  .refine(({ roles, types, include }) => roles ?? types ?? include, { message: 'must have roles, types or include' });
export type SlotCriteria = z.infer<typeof accepts>;

interface Limits {
  id: string;
  /** Mandatory up to `min`, optional from there to `max`. */
  min: number;
  max: number;
}
/** A place for units. */
export interface CompanySlot extends Limits {
  accepts: SlotCriteria;
  children?: never;
}
/** A part of the company, such as a section, with its own slots. */
export interface CompanyGroup extends Limits {
  children: CompanyRule[];
  accepts?: never;
}
export type CompanyRule = CompanyGroup | CompanySlot;

const companyRule = z
  .strictObject({
    id: text,
    min: countInt,
    max: positiveInt,
    accepts: accepts.optional(),
    get children(): z.ZodOptional<z.ZodArray<z.ZodType<CompanyRule>>> {
      return z.array(companyRule).min(1).optional();
    },
  })
  .refine((rule) => rule.min <= rule.max, { path: ['min'], message: 'must not exceed "max"' })
  .refine((rule) => !rule.accepts !== !rule.children, {
    message: 'must have either "accepts" or "children"',
  }) as unknown as z.ZodType<CompanyRule>;

export const companySchema = z.strictObject({
  id: text,
  name: text,
  faction: factionId,
  classification: z.enum(UNIT_TYPES),
  /** Set until the composition has been reviewed. */
  draft: z.literal(true).optional(),
  rules: z.array(companyRule).min(1),
});
export type CompanyType = z.infer<typeof companySchema>;
