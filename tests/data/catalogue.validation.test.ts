import { expect, it } from 'vitest';
import {
  allCompanies,
  allUnits,
  infantryEntries,
  ruleset,
  towedEntries,
  vehicleEntries,
  weaponEntries,
} from '../../src/data/catalogue';
import { validateCatalogue } from '../../src/domain/schema/validate';
import { SHORT_NAME_LENGTH } from '../../src/domain/schema/unit';
import type { CompanyRule } from '../../src/domain/types';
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

it('has a short name for every unit, different from the others of its faction', () => {
  expect(allUnits.filter(({ shortName }) => shortName.length > SHORT_NAME_LENGTH).map(({ id }) => id)).toEqual([]);
  const names = allUnits.map(({ faction, shortName }) => `${faction}: ${shortName}`);
  expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
});

it('has the texts of every company in both languages', () => {
  const ids = (rules: CompanyRule[]): string[] => rules.flatMap((rule) => [rule.id, ...ids(rule.children ?? [])]);
  const keys = allCompanies.flatMap(({ id, rules }) => [
    `companies.catalogue.${id}.description`,
    ...ids(rules).map((slot) => `companies.catalogue.${id}.slots.${slot}`),
  ]);

  for (const lng of ['en', 'es']) {
    expect(keys.filter((key) => !i18n.exists(key, { lng, fallbackLng: [] }))).toEqual([]);
  }
});
