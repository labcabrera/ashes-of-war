import { describe, expect, it } from 'vitest';
import { filterUnits, sortUnits, type UnitFilters } from '../../src/domain/search/units';
import type { Unit, Weapon } from '../../src/domain/types';

const movement = (road: number) => {
  const pace = { road, crossCountry: 1, rough: 1 };
  return { tactical: pace, cruise: pace, dash: pace };
};
const unit = (values: Partial<Unit>) =>
  ({ type: 'tank', faction: 'german', from: 1939, to: 1945, cost: 10, movement: movement(20), ...values }) as Unit;
const armor = (value: number) => ({ front: { value } }) as Unit['armor'];

const units = [
  unit({ id: 'tiger', name: 'Tiger I', from: 1942, cost: 48, armor: armor(10), movement: movement(45),
    weapons: [{ id: 'kwk-36', count: 1, type: 'turret' }] }),
  unit({ id: 'panzer-ii', name: 'Panzer II', to: 1943, cost: 15, armor: armor(3), movement: movement(40),
    weapons: [{ id: 'kwk-30', count: 1, type: 'turret' }], keywords: ['recon'] as Unit['keywords'] }),
  unit({ id: 'squad', name: 'Squad', type: 'infantry', faction: 'soviet-union', cost: 9, movement: movement(6) }),
];
const gun = (id: string, base: number) =>
  ({ id, profiles: [{ id: 'ap', penetration: { base, calculated: false } }] }) as unknown as Weapon;
const weapons = new Map([gun('kwk-36', 12), gun('kwk-30', 2)].map((weapon) => [weapon.id, weapon]));

const none: UnitFilters = { name: '', factions: [], types: [], keywords: [] };
const found = (filters: Partial<UnitFilters>) => filterUnits(units, { ...none, ...filters }).map(({ id }) => id);
const sorted = (key: Parameters<typeof sortUnits>[1]['key'], descending: boolean) =>
  sortUnits(units, { key, descending }, weapons).map(({ id }) => id);

describe('filterUnits', () => {
  it('excludes units not available in any year of the range', () => {
    expect(found({ yearFrom: 1939, yearTo: 1941 })).toEqual(['panzer-ii', 'squad']);
    expect(found({ yearFrom: 1944 })).toEqual(['tiger', 'squad']);
  });

  it('finds the units that carry a weapon', () => {
    expect(found({ weapon: 'kwk-36' })).toEqual(['tiger']);
  });

  it('finds a keyword whatever its value', () => {
    const carriers = ['transport-10', 'transport-12', 'radio'].map((keyword) => unit({ id: keyword, name: keyword, keywords: [keyword] }));
    const carrying = (...keywords: string[]) => filterUnits(carriers, { ...none, keywords }).map(({ id }) => id);
    expect(carrying('transport')).toEqual(['transport-10', 'transport-12']);
    expect(carrying('radio', 'transport')).toHaveLength(3);
    expect(carrying('trans')).toEqual([]);
  });

  it('combines the remaining filters', () => {
    expect(found({ name: ' TIGER ' })).toEqual(['tiger']);
    expect(found({ factions: ['german'], costMax: 20 })).toEqual(['panzer-ii']);
    expect(found({ types: ['infantry', 'tank'], costMin: 10 })).toEqual(['tiger', 'panzer-ii']);
    expect(found({ keywords: ['recon'] as UnitFilters['keywords'] })).toEqual(['panzer-ii']);
  });
});

describe('sortUnits', () => {
  it('sorts by every value in both directions', () => {
    expect(sorted('name', false)).toEqual(['panzer-ii', 'squad', 'tiger']);
    expect(sorted('cost', false)).toEqual(['squad', 'panzer-ii', 'tiger']);
    expect(sorted('cost', true)).toEqual(['tiger', 'panzer-ii', 'squad']);
    expect(sorted('roadSpeed', true)).toEqual(['tiger', 'panzer-ii', 'squad']);
  });

  it('lists units without the value last in both directions', () => {
    expect(sorted('frontArmour', true)).toEqual(['tiger', 'panzer-ii', 'squad']);
    expect(sorted('frontArmour', false)).toEqual(['panzer-ii', 'tiger', 'squad']);
    expect(sorted('penetration', true)).toEqual(['tiger', 'panzer-ii', 'squad']);
    expect(sorted('penetration', false)).toEqual(['panzer-ii', 'tiger', 'squad']);
  });
});
