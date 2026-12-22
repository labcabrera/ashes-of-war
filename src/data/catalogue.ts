/**
 * Loads the catalogue: one JSON file per entry, grouped by kind and faction. `allUnits` and
 * `allWeapons` carry the game values calculated with the published ruleset.
 */
import { deriveCatalogue } from '../domain/ruleset/derive';
import type { CompanyType, InfantryEntry, Ruleset, TowedEntry, UnitEntry, VehicleEntry, WeaponEntry } from '../domain/types';
import rulesetJson from './ruleset.json';

export const infantryEntries = Object.values(import.meta.glob<InfantryEntry>('./infantry/*/*.json', { eager: true, import: 'default' }));
export const vehicleEntries = Object.values(import.meta.glob<VehicleEntry>('./vehicles/*/*.json', { eager: true, import: 'default' }));
export const towedEntries = Object.values(import.meta.glob<TowedEntry>('./towed/*/*.json', { eager: true, import: 'default' }));
export const weaponEntries = Object.values(import.meta.glob<WeaponEntry>('./weapons/*/*.json', { eager: true, import: 'default' }));
export const allCompanies = Object.values(import.meta.glob<CompanyType>('./companies/*/*.json', { eager: true, import: 'default' }));

export const unitEntries: UnitEntry[] = [...infantryEntries, ...vehicleEntries, ...towedEntries];
export const companiesById: ReadonlyMap<string, CompanyType> = new Map(allCompanies.map((company) => [company.id, company]));

export const ruleset: Ruleset = rulesetJson;

export const { units: allUnits, weapons: allWeapons } = deriveCatalogue(
  { units: unitEntries, weapons: weaponEntries },
  ruleset,
);

export const unitsById = new Map(allUnits.map((unit) => [unit.id, unit]));
export const weaponsById = new Map(allWeapons.map((weapon) => [weapon.id, weapon]));
/** What the army logic needs to know. */
export const catalogue = { units: unitsById, companies: companiesById };
export const unitEntriesById = new Map(unitEntries.map((entry) => [entry.id, entry]));
export const weaponEntriesById = new Map(weaponEntries.map((entry) => [entry.id, entry]));
