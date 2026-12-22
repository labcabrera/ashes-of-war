/**
 * Schema of company types. Their texts are in the translation files, under `companies.catalogue`.
 */
import { z } from 'zod';
import { countInt, factionId, positiveInt, text } from './common.ts';
import { COMPANY_SLOT_ROLES, UNIT_TYPES } from './values.ts';

export interface CompanyUnitRule {
  id: string;
  role: (typeof COMPANY_SLOT_ROLES)[number];
  unitType: (typeof UNIT_TYPES)[number];
  unitId?: string;
  min: number;
  max: number;
  children?: CompanyUnitRule[];
}

const companyRule: z.ZodType<CompanyUnitRule> = z
  .strictObject({
    id: text,
    role: z.enum(COMPANY_SLOT_ROLES),
    unitType: z.enum(UNIT_TYPES),
    unitId: text.optional(),
    min: countInt,
    max: positiveInt,
    get children() {
      return z.array(companyRule).optional();
    },
  })
  .refine((rule) => rule.min <= rule.max, { path: ['min'], message: 'must not exceed "max"' });

export const companySchema = z.strictObject({
  id: text,
  name: text,
  faction: factionId,
  classification: z.enum(UNIT_TYPES),
  rules: z.array(companyRule).min(1),
});
export type CompanyType = z.infer<typeof companySchema>;
