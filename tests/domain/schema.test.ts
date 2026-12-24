import { describe, expect, it } from 'vitest';
import ruleset from '../../src/data/ruleset.json';
import { rulesetSchema } from '../../src/domain/schema/ruleset';
import { validateCatalogue, type CatalogueSource } from '../../src/domain/schema/validate';

const meta = { faction: 'german', from: 1942, to: 1945, reviewedAt: '2026-06-10' };
const checks = { resilience: 3, recover: 3, morale: 4 };
const movement = Object.fromEntries(
  ['tactical', 'cruise', 'dash'].map((pace) => [pace, { road: 3, crossCountry: 2, rough: 1 }]),
);
const plate = { thicknessMM: 80, inclinationDeg: 10 };
const sourceUrl = 'https://example.org/tank';

const infantry = {
  ...meta,
  id: 'german-squad',
  name: 'Squad',
  type: 'infantry',
  roles: ['command'],
  historical: { members: 12, sourceUrl },
  game: { ...checks, cost: 11, hitPoints: 3, movement, members: 10, baseCount: 2, weapons: [{ id: 'gun', count: 1, type: 'normal' }] },
};
const vehicle = {
  ...meta,
  id: 'german-tank',
  name: 'Tank',
  type: 'tank',
  historical: {
    combatWeightTons: 24,
    productionStart: 1942,
    productionEnd: 1943,
    speedKmh: { road: 38, offRoad: 16 },
    armor: { front: plate, side: plate, rear: plate, exposed: plate },
    sourceUrl,
  },
  game: { ...checks },
};
const towed = {
  ...meta,
  id: 'german-pak',
  name: 'PaK',
  type: 'towed-anti-tank',
  historical: { combatWeightTons: 1.5, sourceUrl },
  game: { ...checks, cost: 24, hitPoints: 8, movement, casualtiesThreshold: 3 },
};
const weapon = {
  ...meta,
  id: 'gun',
  name: 'Gun',
  type: 'hard',
  historical: { sourceUrl },
  game: { profiles: [{ id: 'ap', name: 'AP', shots: 1, ballistic: 3, rangeModifier: '50/20/-1', armourPenetration: 9 }] },
};
const company = {
  id: 'german-company',
  name: 'Company',
  faction: 'german',
  classification: 'infantry',
  rules: [{ id: 'hq', min: 1, max: 1, accepts: { roles: ['command'] } }],
};

const valid: CatalogueSource = {
  infantry: [infantry],
  vehicles: [vehicle],
  towed: [towed],
  weapons: [weapon],
  companies: [company],
  ruleset,
};
const without = (value: object, key: string) => Object.fromEntries(Object.entries(value).filter(([k]) => k !== key));

const companyWith = (rule: object) => ({ ...company, rules: [{ ...company.rules[0], ...rule }] });
const errorsOf = (change: Partial<CatalogueSource>) => validateCatalogue({ ...valid, ...change });

describe('catalogue schemas', () => {
  it('rejects a stored copy of a calculated value', () => {
    const facing = { value: 8 };
    const errors = errorsOf({
      vehicles: [{ ...vehicle, game: { ...vehicle.game, armor: { front: facing, side: facing, rear: facing, exposed: facing }, movement } }],
    });

    expect(errors).toContainEqual(expect.stringMatching(/^german-tank: .*armor/));
    expect(errors).toContain('german-tank: game.movement is calculated and must not be stored');
  });

  it('requires by hand what cannot be calculated', () => {
    const slow = { ...vehicle, historical: without(vehicle.historical, 'speedKmh') };
    expect(errorsOf({ vehicles: [slow] })).toContain('german-tank: game.movement is required because it is not calculated');
  });

  it('reports every problem together', () => {
    const errors = errorsOf({
      towed: [{ ...towed, game: without(towed.game, 'cost') }],
      companies: [companyWith({ accepts: { include: ['german-nobody', 'german-squad'] } })],
    });

    expect(errors).toEqual(
      expect.arrayContaining([
        'german-pak: game.cost is required because it is not calculated',
        'german-company: slot "hq" refers to unknown unit "german-nobody"',
      ]),
    );
  });

  it('requires the role of infantry and a known role', () => {
    expect(errorsOf({ infantry: [without(infantry, 'roles')], companies: [] })).toContainEqual(expect.stringMatching(/^german-squad: roles/));
    expect(errorsOf({ infantry: [{ ...infantry, roles: ['cook'] }], companies: [] })).toContainEqual(expect.stringMatching(/^german-squad: roles.0/));
  });

  it.each([
    ['a slot nobody can fill', { accepts: { roles: ['sniper'] } }, 'no unit fits slot "hq"'],
    ['a rule that is neither slot nor group', { accepts: undefined }, 'must have either'],
    ['a rule that is both', { children: [{ id: 'x', min: 1, max: 1, accepts: { types: ['tank'] } }] }, 'must have either'],
    ['criteria with only exclusions', { accepts: { exclude: ['german-squad'] } }, 'must have roles, types or include'],
    ['a minimum above the maximum', { min: 2 }, 'must not exceed'],
    ['a repeated rule id', { accepts: undefined, children: [{ id: 'hq', min: 1, max: 1, accepts: { types: ['tank'] } }] }, 'is repeated'],
  ])('rejects %s', (_, rule, message) => {
    expect(errorsOf({ companies: [companyWith(rule)] })).toContainEqual(expect.stringContaining(message));
  });

  it('requires the real composition of infantry, which may differ from the game', () => {
    expect(errorsOf({ infantry: [without(infantry, 'historical')] })).toContainEqual(expect.stringMatching(/^german-squad: historical/));
    expect(infantry.historical.members).not.toBe(infantry.game.members);
    expect(errorsOf({ infantry: [infantry] })).toEqual([]);
  });

  it('requires weapons for infantry other than medics', () => {
    const unarmed = { ...infantry, game: without(infantry.game, 'weapons') };
    const error = 'german-squad: game.weapons is required for infantry other than medics';
    expect(errorsOf({ infantry: [unarmed] })).toContain(error);
    expect(errorsOf({ infantry: [{ ...infantry, game: { ...infantry.game, weapons: [] } }] })).toContain(error);
    expect(errorsOf({ infantry: [infantry, { ...unarmed, id: 'german-medic', roles: ['medic'] }] })).toEqual([]);
  });

  it('rejects infantry available before one of its weapons', () => {
    expect(errorsOf({ infantry: [{ ...infantry, from: 1939 }] })).toEqual([
      'german-squad: game.weapons.0.id "gun" is not available until 1942, after the unit (1939)',
    ]);
  });

  it('requires a source and a review date for historical data', () => {
    expect(errorsOf({ weapons: [{ ...weapon, historical: {} }] })).toContainEqual(expect.stringMatching(/^gun: historical.sourceUrl/));
    expect(errorsOf({ weapons: [{ ...weapon, reviewedAt: undefined }] })).toContain('gun: reviewedAt is required with historical data');
  });

  it('rejects a unit available before it was built', () => {
    const early = { ...vehicle, historical: { ...vehicle.historical, productionStart: 1944, productionEnd: 1945 } };
    expect(errorsOf({ vehicles: [early] })).toContain('german-tank: from must lie within the production years');
  });

  it('rejects an exception without a reason or for a value that is not calculated', () => {
    const noReason = { ...vehicle, overrides: { toHit: { value: 4 } } };
    expect(errorsOf({ vehicles: [noReason] })).toContainEqual(expect.stringMatching(/^german-tank: overrides.toHit.reason/));

    const notCalculated = { ...infantry, overrides: { cost: { value: 4, reason: 'Playtest' } } };
    expect(errorsOf({ infantry: [notCalculated] })).toContain('german-squad: overrides.cost replaces a value that is not calculated');
  });

  it('rejects unknown weapons, repeated ids and plates measured from horizontal', () => {
    const armed = { ...infantry, game: { ...infantry.game, weapons: [{ id: 'missing', count: 1, type: 'normal' }] } };
    expect(errorsOf({ infantry: [armed] })).toContain('german-squad: game.weapons.0.id refers to unknown weapon "missing"');
    expect(errorsOf({ infantry: [infantry, infantry] })).toContain('german-squad: id is repeated');

    const vertical = { ...vehicle.historical.armor, side: { thicknessMM: 90, inclinationDeg: 90 } };
    expect(errorsOf({ vehicles: [{ ...vehicle, historical: { ...vehicle.historical, armor: vertical } }] })).toContainEqual(
      expect.stringMatching(/^german-tank: historical.armor.side.inclinationDeg/),
    );
  });

  it('checks penetration tables', () => {
    const withTable = (ammunition: object, profile = weapon.game.profiles[0]!) => ({
      ...weapon,
      historical: { sourceUrl, ammunition: { ap: ammunition } },
      game: { profiles: [profile] },
    });
    const table = [{ rangeM: 100, penetrationMM: 132 }, { rangeM: 500, penetrationMM: 110 }];

    expect(errorsOf({ weapons: [withTable({ penetrationTable: table })] })).toEqual([
      'gun: historical.ammunition.ap.penetrationAngleDeg is required with a table',
      'gun: game.profiles.0.armourPenetration is calculated and must not be stored',
    ]);
  });

  it('accepts the published ruleset and rejects incomplete ones', () => {
    expect(rulesetSchema.safeParse(ruleset).success).toBe(true);
    expect(rulesetSchema.safeParse(without(ruleset, 'armour')).success).toBe(false);
  });

  it.each(['towedBands', 'vehicleBands'] as const)('rejects %s that are not sorted by weight', (bands) => {
    const toHit = { ...ruleset.toHit, [bands]: [...ruleset.toHit[bands]].reverse() };
    expect(rulesetSchema.safeParse({ ...ruleset, toHit }).error?.issues).toEqual([expect.objectContaining({ message: 'must be sorted by weight' })]);
  });

  it('accepts valid entries of every kind', () => {
    expect(validateCatalogue(valid)).toEqual([]);
  });
});
