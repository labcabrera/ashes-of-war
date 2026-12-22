/**
 * Validates the whole catalogue at once and reports every problem with the entry and field it
 * belongs to. Used by the tests; the application does not validate its bundled data.
 */
import type { z } from 'zod';
import { slotsOf, unitFitsSlot } from '../army/slots.ts';
import { companySchema, type CompanyRule } from './organisation.ts';
import { rulesetSchema } from './ruleset.ts';
import { infantryEntrySchema, towedEntrySchema, vehicleEntrySchema } from './unit.ts';
import { weaponEntrySchema } from './weapon.ts';

export interface CatalogueSource {
  infantry: unknown[];
  vehicles: unknown[];
  towed: unknown[];
  weapons: unknown[];
  companies: unknown[];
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

const allRules = (rules: CompanyRule[]): CompanyRule[] =>
  rules.flatMap((rule) => [rule, ...allRules(rule.children ?? [])]);

export function validateCatalogue(source: CatalogueSource): string[] {
  const errors: string[] = [];
  /** Units, weapons and companies are looked up by id separately, so they may share one. */
  const seen: Record<string, Set<string>> = {};

  const check = <T>(kind: 'units' | 'weapons' | 'companies', schema: z.ZodType<T>, values: unknown[]): T[] => {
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

  const weapons = check('weapons', weaponEntrySchema, source.weapons);
  const units = [
    ...check('units', infantryEntrySchema, source.infantry),
    ...check('units', vehicleEntrySchema, source.vehicles),
    ...check('units', towedEntrySchema, source.towed),
  ];
  const companies = check('companies', companySchema, source.companies);
  errors.push(...schemaErrors(rulesetSchema, source.ruleset, 'ruleset'));

  const unitIds = new Set([...source.infantry, ...source.vehicles, ...source.towed].map((unit) => idOf(unit, '')));
  const weaponIds = new Set(source.weapons.map((weapon) => idOf(weapon, '')));
  for (const unit of units) {
    unit.game.weapons?.forEach(({ id }, index) => {
      if (!weaponIds.has(id)) errors.push(`${unit.id}: game.weapons.${index}.id refers to unknown weapon "${id}"`);
    });
  }
  /** Infantry only: vehicles may start before the weapon entry they share with other units. */
  const weaponById = new Map(weapons.map((weapon) => [weapon.id, weapon]));
  for (const unit of units) {
    if (unit.type !== 'infantry') continue;
    unit.game.weapons?.forEach(({ id }, index) => {
      const weapon = weaponById.get(id);
      if (weapon && weapon.from > unit.from) {
        errors.push(`${unit.id}: game.weapons.${index}.id "${id}" is not available until ${weapon.from}, after the unit (${unit.from})`);
      }
    });
  }
  for (const company of companies) {
    const slotIds = new Set<string>();
    for (const { id } of allRules(company.rules)) {
      if (slotIds.has(id)) errors.push(`${company.id}: rule id "${id}" is repeated`);
      slotIds.add(id);
    }
    for (const slot of slotsOf(company.rules)) {
      for (const unitId of [...(slot.accepts.include ?? []), ...(slot.accepts.exclude ?? [])]) {
        if (!unitIds.has(unitId)) errors.push(`${company.id}: slot "${slot.id}" refers to unknown unit "${unitId}"`);
      }
      if (!units.some((unit) => unitFitsSlot(unit, slot, company.faction))) {
        errors.push(`${company.id}: no unit fits slot "${slot.id}"`);
      }
    }
  }
  return errors;
}
