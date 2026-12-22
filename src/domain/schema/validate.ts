/**
 * Validates the whole catalogue at once and reports every problem with the entry and field it
 * belongs to. Used by the tests; the application does not validate its bundled data.
 */
import type { z } from 'zod';
import { armyTypeSchema, companySchema, type CompanyUnitRule } from './organisation.ts';
import { rulesetSchema } from './ruleset.ts';
import { infantryEntrySchema, towedEntrySchema, vehicleEntrySchema } from './unit.ts';
import { weaponEntrySchema } from './weapon.ts';

export interface CatalogueSource {
  infantry: unknown[];
  vehicles: unknown[];
  towed: unknown[];
  weapons: unknown[];
  companies: unknown[];
  armyTypes: unknown[];
  ruleset: unknown;
}

const idOf = (value: unknown, fallback: string) =>
  value && typeof value === 'object' && 'id' in value && value.id ? String(value.id) : fallback;

/** Problems of one value, as "<name>: <field> <message>". */
export function schemaErrors(schema: z.ZodType, value: unknown, name: string): string[] {
  const result = schema.safeParse(value);
  return result.success
    ? []
    : result.error.issues.map(({ path, message }) => `${name}: ${path.join('.') || '(entry)'} ${message}`);
}

function companyUnitIds(rules: CompanyUnitRule[]): string[] {
  return rules.flatMap((rule) => [...(rule.unitId ? [rule.unitId] : []), ...companyUnitIds(rule.children ?? [])]);
}

export function validateCatalogue(source: CatalogueSource): string[] {
  const errors: string[] = [];
  /** Units, weapons and companies are looked up by id separately, so they may share one. */
  const seen: Record<string, Set<string>> = {};

  const check = <T>(kind: 'units' | 'weapons' | 'companies' | 'armyTypes', schema: z.ZodType<T>, values: unknown[]): T[] => {
    const ids = (seen[kind] ??= new Set());
    return values.flatMap((value, index) => {
      const id = idOf(value, `${kind}[${index}]`);
      if (ids.has(id)) errors.push(`${id}: id is repeated`);
      ids.add(id);
      errors.push(...schemaErrors(schema, value, id));
      const result = schema.safeParse(value);
      return result.success ? [result.data] : [];
    });
  };

  check('weapons', weaponEntrySchema, source.weapons);
  const units = [
    ...check('units', infantryEntrySchema, source.infantry),
    ...check('units', vehicleEntrySchema, source.vehicles),
    ...check('units', towedEntrySchema, source.towed),
  ];
  const companies = check('companies', companySchema, source.companies);
  check('armyTypes', armyTypeSchema, source.armyTypes);
  errors.push(...schemaErrors(rulesetSchema, source.ruleset, 'ruleset'));

  const unitIds = new Set([...source.infantry, ...source.vehicles, ...source.towed].map((unit) => idOf(unit, '')));
  const weaponIds = new Set(source.weapons.map((weapon) => idOf(weapon, '')));
  for (const unit of units) {
    unit.game.weapons?.forEach(({ id }, index) => {
      if (!weaponIds.has(id)) errors.push(`${unit.id}: game.weapons.${index}.id refers to unknown weapon "${id}"`);
    });
  }
  for (const company of companies) {
    for (const id of companyUnitIds(company.rules)) {
      if (!unitIds.has(id)) errors.push(`${company.id}: rules refer to unknown unit "${id}"`);
    }
  }
  return errors;
}
