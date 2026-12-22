/**
 * Schemas of company types and army types.
 */
import { z } from 'zod';
import { countInt, factionId, positiveInt, text, year } from './common.ts';
import { COMPANY_SLOT_ROLES, UNIT_TYPES } from './values.ts';

export interface CompanyUnitRule {
  id: string;
  role: (typeof COMPANY_SLOT_ROLES)[number];
  label: string;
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
    label: text,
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
  description: text,
  rules: z.array(companyRule).min(1),
});
export type CompanyType = z.infer<typeof companySchema>;

export const armyTypeSchema = z.strictObject({
  id: text,
  name: text,
  description: text,
  faction: factionId.optional(),
  yearRange: z.strictObject({ start: year, end: year }).optional(),
  pointBudget: positiveInt,
  resourcePools: z.array(z.strictObject({ key: text, label: text, max: countInt })),
});
export type ArmyType = z.infer<typeof armyTypeSchema>;
