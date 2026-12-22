import { describe, expect, it } from 'vitest';
import { ruleset } from '../../src/data/catalogue';
import { compareCatalogues } from '../../src/domain/ruleset/compare';
import { deriveCatalogue, deriveUnit } from '../../src/domain/ruleset/derive';
import type { VehicleEntry } from '../../src/domain/types';
import { squad, tank } from './fixtures';

const withHistorical = (change: Partial<VehicleEntry['historical']>): VehicleEntry => ({
  ...tank,
  historical: { ...tank.historical, ...change },
});

describe('movement', () => {
  it('takes road movement from road speed and the rest from off-road speed', () => {
    expect(deriveUnit(tank, ruleset).movement).toEqual({
      tactical: { road: 18, crossCountry: 9, rough: 5 },
      cruise: { road: 32, crossCountry: 16, rough: 8 },
      dash: { road: 40, crossCountry: 20, rough: 10 },
    });
  });

  it('lowers only cross-country movement for a vehicle with poor off-road speed', () => {
    const slow = deriveUnit(withHistorical({ speedKmh: { road: 40, offRoad: 10 } }), ruleset).movement.tactical;
    const normal = deriveUnit(tank, ruleset).movement.tactical;
    expect(slow.road).toBe(normal.road);
    expect(slow.crossCountry).toBeLessThan(normal.crossCountry);
  });

  it('keeps hand-written movement without historical speeds', () => {
    expect(deriveUnit(squad, ruleset).movement).toBe(squad.game.movement);
  });

  it('follows the ruleset without touching the entries', () => {
    const faster = structuredClone(ruleset);
    faster.movement.paces.tactical = 0.9;
    const before = structuredClone(tank);
    expect(deriveUnit(tank, faster).movement.tactical.road).toBe(36);
    expect(tank).toEqual(before);
  });
});

describe('armour', () => {
  it('gives 9 points to a 51 mm plate at 56 degrees', () => {
    expect(deriveUnit(tank, ruleset).armor?.front.value).toBe(9);
  });
});

describe('to-hit', () => {
  it('makes heavier vehicles easier to hit than infantry', () => {
    const values = [8, 24, 38, 57].map((combatWeightTons) => deriveUnit(withHistorical({ combatWeightTons }), ruleset).toHit);
    expect(values).toEqual([6, 5, 4, 3]);
    expect(deriveUnit(squad, ruleset).toHit).toBe(7);
  });
});

describe('exceptions', () => {
  it('uses the exception and keeps the calculated value and the reason', () => {
    const unit = deriveUnit({ ...tank, overrides: { toHit: { value: 6, reason: 'Low profile' } } }, ruleset);
    expect(unit.toHit).toBe(6);
    expect(unit.exceptions).toEqual({ toHit: { reason: 'Low profile', calculated: 5 } });
  });

  it('keeps plate details when armour is an exception', () => {
    const value = { front: 12, side: 4, rear: 4, exposed: 2 };
    const unit = deriveUnit({ ...tank, overrides: { armor: { value, reason: 'Added tracks' } } }, ruleset);
    expect(unit.armor?.front).toMatchObject({ value: 12, armorMM: 51 });
    expect(unit.exceptions.armor?.calculated.front).toBe(9);
  });
});

describe('comparing catalogues', () => {
  it('lists each entry and field that changes, with both values', () => {
    const entries = { units: [tank, squad], weapons: [] };
    const thinner = structuredClone(ruleset);
    thinner.armour.mmPerPoint = 20;
    const { units } = compareCatalogues(deriveCatalogue(entries, ruleset), deriveCatalogue(entries, thinner));

    expect(units.map(({ id }) => id)).toEqual(['german-tank']);
    expect(units[0]?.fields).toContainEqual({ field: 'armour.front', before: 9, after: 5 });
  });
});
