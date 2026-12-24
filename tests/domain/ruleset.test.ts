import { describe, expect, it } from 'vitest';
import { ruleset } from '../../src/data/catalogue';
import { compareCatalogues } from '../../src/domain/ruleset/compare';
import { damageBonus } from '../../src/domain/ruleset/damage';
import { deriveCatalogue, deriveUnit, deriveWeapon } from '../../src/domain/ruleset/derive';
import { penetrationAt, penetrationFromTable } from '../../src/domain/ruleset/penetration';
import { toHitValue } from '../../src/domain/ruleset/to-hit';
import type { VehicleEntry, WeaponEntry } from '../../src/domain/types';
import { gun as pak, squad, tank } from './fixtures';
import { rulesetSchema } from '../../src/domain/schema/ruleset';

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
    const values = [8, 10, 10.1, 35, 35.1, 57].map((combatWeightTons) => deriveUnit(withHistorical({ combatWeightTons }), ruleset).toHit);
    expect(values).toEqual([7, 7, 6, 6, 5, 5]);
    expect(deriveUnit(squad, ruleset).toHit).toBe(8);
    expect(toHitValue({ ...tank, type: 'aircraft' }, ruleset)).toBe(7);
  });

  it('makes heavier towed weapons easier to hit, whatever their type', () => {
    for (const type of ['towed-anti-tank', 'towed-anti-aircraft', 'towed-artillery'] as const) {
      const values = [0.3, 0.7, 0.71, 3, 3.01, 7].map((combatWeightTons) =>
        deriveUnit({ ...pak, type, historical: { ...pak.historical, combatWeightTons } }, ruleset).toHit);
      expect(values).toEqual([7, 7, 6, 6, 5, 5]);
    }
  });
});

describe('penetration', () => {
  const table = [[100, 132], [500, 110], [1000, 99], [1500, 91], [2000, 83]].map(([rangeM, penetrationMM]) => ({
    rangeM: rangeM as number,
    penetrationMM: penetrationMM as number,
  }));
  const gun: WeaponEntry = {
    id: 'german-gun',
    name: 'Gun',
    type: 'hard',
    faction: 'german',
    from: 1942,
    to: 1945,
    reviewedAt: '2026-06-10',
    historical: {
      ammunition: { ap: { penetrationAngleDeg: 30, penetrationTable: table } },
      sourceUrl: 'https://example.org/gun',
    },
    game: {
      profiles: [
        { id: 'ap', name: 'AP', shots: 1, ballistic: 3, rangeModifier: '50/20/-1' },
        { id: 'heat', name: 'HEAT', shots: 1, ballistic: 2, rangeModifier: '25/10/-2', armourPenetration: 10 },
      ],
    },
  };

  it('gives the KwK 36 a profile of 11 24/20/-1', () => {
    expect(penetrationFromTable({ penetrationAngleDeg: 30, penetrationTable: table }, ruleset)).toEqual({
      base: 11, baseDistance: 24, step: 20, modifier: -1,
    });
  });

  it('takes the reduction from the base value, which is never below 0', () => {
    const base = (reduction: number) =>
      penetrationFromTable({ penetrationAngleDeg: 30, penetrationTable: table }, { ...ruleset, penetration: { ...ruleset.penetration, reduction } })?.base;
    expect([0, 1, 2, 20].map(base)).toEqual([12, 11, 10, 0]);
  });

  it('has no reduction in rulesets from before it existed', () => {
    const { reduction, ...penetration } = ruleset.penetration;
    expect(reduction).toBe(1);
    expect(rulesetSchema.parse({ ...ruleset, penetration }).penetration.reduction).toBe(0);
  });

  it('counts the slope of the plate the table was measured against', () => {
    expect(penetrationFromTable({ penetrationAngleDeg: 0, penetrationTable: table }, ruleset)?.base).toBe(10);
  });

  it('falls by one point for every started step beyond the base distance', () => {
    const profile = { base: 10, baseDistance: 24, step: 20, modifier: -1 };
    expect([24, 30, 44, 45].map((inches) => penetrationAt(profile, inches))).toEqual([10, 9, 9, 8]);
  });

  it('keeps hand-written penetration without a table and marks it', () => {
    const profiles = deriveWeapon(gun, ruleset).profiles;
    expect(profiles[0]?.penetration).toMatchObject({ base: 11, calculated: true });
    expect(profiles[1]?.penetration).toEqual({ base: 10, calculated: false });
  });

  it('accepts a justified exception', () => {
    const value = { base: 13, baseDistance: 24, step: 20, modifier: -1 };
    const [profile] = deriveWeapon({ ...gun, overrides: { ap: { value, reason: 'Playtest' } } }, ruleset).profiles;
    expect(profile?.penetration).toMatchObject({ base: 13, exception: { reason: 'Playtest', calculated: { base: 11 } } });
  });

  it('raises the cost of the vehicle that carries the gun', () => {
    const armed = { ...tank, game: { ...tank.game, weapons: [{ id: gun.id, count: 1, type: 'turret' as const }] } };
    const [unarmedUnit, armedUnit] = deriveCatalogue({ units: [tank, armed], weapons: [gun] }, ruleset).units;
    expect(armedUnit?.cost).toBeGreaterThan(unarmedUnit?.cost ?? Infinity);
  });
});

describe('hitting', () => {
  it('needs a 6 to hit infantry with a rifle and no modifiers', () => {
    expect(ruleset.toHit.infantry - 2).toBe(6);
  });
});

describe('vehicle hit points', () => {
  it('gives more to a 57-tonne tank than to a 5-tonne armoured car, up to a maximum', () => {
    const values = [5, 57, 188].map((combatWeightTons) => deriveUnit(withHistorical({ combatWeightTons }), ruleset).hitPoints);
    expect(values).toEqual([4, 11, 12]);
  });
});

describe('exceptions', () => {
  it('uses the exception and keeps the calculated value and the reason', () => {
    const unit = deriveUnit({ ...tank, overrides: { toHit: { value: 7, reason: 'Low profile' } } }, ruleset);
    expect(unit.toHit).toBe(7);
    expect(unit.exceptions).toEqual({ toHit: { reason: 'Low profile', calculated: 6 } });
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

describe('weapon damage', () => {
  it.each([
    [30, 0], [31, 1], [60, 1], [75, 2], [80, 2], [105, 3], [130, 4], [152, 5],
  ])('of %i mm is %i', (calibre, value) => {
    expect(damageBonus({ id: 'ap' }, calibre, ruleset)).toBe(value);
  });

  it('is the same for every shaped charge', () => {
    expect(damageBonus({ id: 'heat' }, 60, ruleset)).toBe(3);
    expect(damageBonus({ id: 'rocket', characteristics: ['heat', 'one-shot'] }, 149, ruleset)).toBe(3);
  });
});
