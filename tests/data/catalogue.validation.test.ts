import { expect, it } from 'vitest';
import armyTypesData from '../../src/data/army-types/army-types.json';
import {
  allCompanies,
  infantryEntries,
  ruleset,
  towedEntries,
  vehicleEntries,
  weaponEntries,
} from '../../src/data/catalogue';
import { validateCatalogue } from '../../src/domain/schema/validate';

it('has no errors in any entry, company, army type or the ruleset', () => {
  const errors = validateCatalogue({
    infantry: infantryEntries,
    vehicles: vehicleEntries,
    towed: towedEntries,
    weapons: weaponEntries,
    companies: allCompanies,
    armyTypes: armyTypesData.armyTypes,
    ruleset,
  });

  expect(errors).toEqual([]);
});
