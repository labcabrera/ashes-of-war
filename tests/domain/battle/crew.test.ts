/**
 * What a vehicle fires in its turn: its main gun, its machine guns, or everything with a penalty.
 */
import { describe, expect, it } from 'vitest';
import { allUnits } from '../../../src/data/catalogue';
import { aimsOf, isFullWith, nextShot } from '../../../src/domain/battle/aims';
import { partOf } from '../../../src/domain/battle/crew';
import type { Placed } from '../../../src/domain/battle/field';
import { isMachineGun, planShot, weaponsOf } from '../../../src/domain/battle/fire';
import { isRefusal, type Battle, type Order } from '../../../src/domain/battle/types';
import { GRENADIERS, PAK, play, reasonFor, RIFLES, rules, scene, TIGER, unit } from './helpers';

const [GUN, COAXIAL, ROOF, HULL] = [0, 1, 2, 3];
const KV = 'soviet-union-kv-1-1941';
const battle = (tank: string = TIGER, extra = {}) => scene('combat', [
  { unitId: tank, side: 0, at: { x: 30, y: 24 }, ...extra },
  { unitId: tank === TIGER ? RIFLES : GRENADIERS, side: 1, at: { x: 50, y: 24 } },
  { unitId: tank === TIGER ? RIFLES : GRENADIERS, side: 1, at: { x: 10, y: 24 } },
]);
const shoot = (weapon: number, target = '1-1', isFull = false): Order =>
  ({ type: 'shoot', unit: '0-1', weapon, profile: weapon === GUN ? 'he' : 'support', target, ...(isFull && { isFull }) });
const penaltyOf = (state: Battle, weapon: number, isFull = false) => {
  const shot = planShot(state, rules, unit(state, '0-1') as Placed, { weapon, profile: weapon === GUN ? 'he' : 'support', target: unit(state, '1-1') as Placed, isFull });
  if (isRefusal(shot)) throw new Error(shot.reason);
  return shot.modifiers.find(({ key }) => key === 'fullFire')?.value;
};

describe('the crew of a vehicle', () => {
  it('fires its main gun with the weapons that have their own gunner, without a penalty', () => {
    const fired = play(battle(), shoot(GUN));
    expect(penaltyOf(battle(), GUN)).toBeUndefined();
    expect(penaltyOf(fired, HULL)).toBeUndefined();
    expect(penaltyOf(fired, ROOF)).toBeUndefined();
    expect(reasonFor(fired, shoot(COAXIAL))).toBe('crew');
    expect(reasonFor(fired, shoot(COAXIAL, '1-1', true))).toBe('crew');
  });

  it('fires all its machine guns without the main gun', () => {
    const fired = play(battle(), shoot(COAXIAL), shoot(HULL));
    expect(penaltyOf(fired, ROOF)).toBeUndefined();
    expect(reasonFor(fired, shoot(GUN))).toBe('crew');
  });

  it('fires everything with a penalty, which lasts the whole turn', () => {
    expect(penaltyOf(battle(), GUN, true)).toBe(-2);
    const fired = play(battle(), shoot(GUN, '1-1', true));
    for (const weapon of [COAXIAL, ROOF, HULL]) expect(penaltyOf(fired, weapon)).toBe(-2);
  });

  it('starts again in its next turn', () => {
    const next = play(play(battle(), shoot(GUN, '1-1', true)), { type: 'next' });
    const again = play({ ...next, active: 1, phase: 'combat' }, { type: 'next' });
    expect(unit(again, '0-1').fire).toBeUndefined();
    expect(unit(again, '0-1').turret).toBeUndefined();
  });

  it('does not limit vehicles without a main gun, infantry nor guns', () => {
    for (const id of [GRENADIERS, PAK, 'german-sd-kfz-251-1', 'german-kradschutzen']) {
      const [own] = scene('combat', [{ unitId: id, side: 0, at: { x: 10, y: 10 } }]).units;
      expect(weaponsOf(own!, rules).map((_, index) => partOf(own!, rules, index)).filter(Boolean)).toEqual([]);
    }
  });

  it('answers on watch with one weapon and no more penalty', () => {
    const start = battle(TIGER, { watching: true, fire: 'full' });
    const shot = planShot(start, rules, unit(start, '0-1') as Placed, { weapon: GUN, profile: 'he', target: unit(start, '1-1') as Placed, isWatch: true });
    expect(isRefusal(shot) ? [] : shot.modifiers.map(({ key }) => key)).not.toContain('fullFire');
  });
});

describe('the rear of the turret', () => {
  const REAR = 3;
  it('points to the other side of the main gun', () => {
    const fired = play(battle(KV), shoot(GUN));
    expect(reasonFor(fired, shoot(REAR))).toBe('turret');
    expect(reasonFor(fired, shoot(REAR, '1-2'))).toBeUndefined();
  });

  it('turns to any side when it fires first, and then limits the front', () => {
    const fired = play(battle(KV), shoot(REAR));
    expect(reasonFor(fired, shoot(GUN))).toBe('turret');
    expect(reasonFor(fired, shoot(GUN, '1-2'))).toBeUndefined();
  });
});

describe('the targets given to the weapons', () => {
  const own = (state: Battle) => unit(state, '0-1') as Placed;
  const [gun, coaxial, hull] = [{ [GUN]: { target: '1-1' } }, { [COAXIAL]: { target: '1-1' } }, { [HULL]: { target: '1-1' } }];

  it('say whether it fires everything, and lower the chances', () => {
    const start = battle();
    const chance = (aims: object) => aimsOf(start, rules, own(start), aims)[GUN]!.chance!;
    expect(isFullWith(start, rules, own(start), { ...gun, ...hull })).toBe(false);
    expect(isFullWith(start, rules, own(start), { ...coaxial, ...hull })).toBe(false);
    expect(isFullWith(start, rules, own(start), { ...gun, ...coaxial })).toBe(true);
    expect(isFullWith(start, rules, own(start), gun, COAXIAL)).toBe(true);
    expect(chance({ ...gun, ...hull })).toBe(chance(gun));
    expect(chance({ ...gun, ...coaxial })).toBeLessThan(chance(gun));
    expect(nextShot(start, rules, '0-1', { ...gun, ...coaxial })).toMatchObject({ weapon: GUN, isFull: true });
    expect(nextShot(start, rules, '0-1', gun)).not.toHaveProperty('isFull');
  });

  it('mark the free weapons', () => {
    expect(aimsOf(battle(), rules, own(battle()), {}).map(({ isFree }) => isFree)).toEqual([false, false, true, true]);
  });

  it('leave out the weapons that share the crew when it is too late', () => {
    const fired = play(battle(), shoot(HULL));
    const weapons = aimsOf(fired, rules, own(fired), { ...gun, ...coaxial });
    expect(weapons[GUN]!.chance).toBeGreaterThan(0);
    expect(weapons[COAXIAL]!.shot).toEqual({ reason: 'crew' });
    const after = play(battle(), shoot(GUN));
    expect(aimsOf(after, rules, own(after), {})[COAXIAL]!.problem).toEqual({ reason: 'crew' });
  });
});

it('every machine gun of a vehicle with a main gun has its own gunner, except the coaxial ones', () => {
  for (const { id, type, weapons = [] } of allUnits) {
    if (type === 'aircraft' || !weapons.some((weapon) => weapon.type !== 'normal')) continue;
    const isGun = (weaponId: string) => isMachineGun(rules.weapons.get(weaponId)!, rules);
    const hasMain = weapons.some((weapon) => weapon.type !== 'normal' && !isGun(weapon.id));
    for (const weapon of weapons) {
      expect(weapon.keywords?.includes('own-gunner') ?? false, `${id}: ${weapon.id}`).toBe(hasMain && isGun(weapon.id) && weapon.type !== 'coaxial');
      if (weapon.keywords?.includes('rear-turret')) expect(weapon.type).toBe('turret');
    }
  }
  expect(allUnits.filter(({ weapons }) => weapons?.some(({ keywords }) => keywords?.includes('rear-turret'))).map(({ id }) => id).sort())
    .toEqual(['soviet-union-is-1', 'soviet-union-is-2', KV]);
});
