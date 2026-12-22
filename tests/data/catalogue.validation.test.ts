import { expect, it } from 'vitest';
import {
  allCompanies,
  infantryEntries,
  ruleset,
  towedEntries,
  vehicleEntries,
  weaponEntries,
} from '../../src/data/catalogue';
import { validateCatalogue } from '../../src/domain/schema/validate';
import type { CompanyUnitRule } from '../../src/domain/types';
import i18n from '../../src/i18n';

it('has no errors in any entry, company or the ruleset', () => {
  const errors = validateCatalogue({
    infantry: infantryEntries,
    vehicles: vehicleEntries,
    towed: towedEntries,
    weapons: weaponEntries,
    companies: allCompanies,
    ruleset,
  });

  expect(errors).toEqual([]);
});

it('has the texts of every company in both languages', () => {
  const ids = (rules: CompanyUnitRule[]): string[] => rules.flatMap((rule) => [rule.id, ...ids(rule.children ?? [])]);
  const keys = allCompanies.flatMap(({ id, rules }) => [
    `companies.catalogue.${id}.description`,
    ...ids(rules).map((slot) => `companies.catalogue.${id}.slots.${slot}`),
  ]);

  for (const lng of ['en', 'es']) {
    expect(keys.filter((key) => !i18n.exists(key, { lng, fallbackLng: [] }))).toEqual([]);
  }
});
