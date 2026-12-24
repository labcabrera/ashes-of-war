import { describe, expect, it } from 'vitest';
import { averageShot } from '../../../../src/domain/battle/opponent/average';
import { fullHitPoints } from '../../../../src/domain/battle/fire';
import type { Placed } from '../../../../src/domain/battle/field';
import type { MapElement } from '../../../../src/domain/map/types';
import { GRENADIERS, PAK, PANZER, play, RIFLES, rules, scene, T34, TIGER, unit, type Piece } from '../helpers';

const GAMES = 6000;
const woods: MapElement = { id: 'w', kind: 'woods', x: 34, y: 24, width: 6, height: 6, angle: 0 };

/** What the engine does to a target in many shots, and what is expected of one. */
function compare(shooter: string, weapon: number, profile: string, target: Partial<Piece> & { unitId: string }, distance = 24, elements: MapElement[] = []) {
  const battleWith = (dice: number) =>
    scene('combat', [{ unitId: shooter, side: 0, at: { x: 34 - distance, y: 24 } }, { side: 1, at: { x: 34, y: 24 }, angle: 180, ...target }], elements, dice);
  const start = battleWith(1);
  const before = unit(start, '1-1') as Placed;
  const isCrew = target.unitId === PAK && profile !== 'apcbc';
  const [rolled, count] = [{ destroyed: 0, lost: 0, disorder: 0 }, GAMES];
  for (let game = 0; game < count; game += 1) {
    const after = unit(play(battleWith(game * 7919 + 1), { type: 'shoot', unit: '0-1', weapon, profile, target: '1-1' }), '1-1');
    rolled.destroyed += (after.status === 'destroyed' ? 1 : 0) / count;
    rolled.lost += (isCrew ? (after.casualties - before.casualties) / (3 - before.casualties) : (before.hitPoints - after.hitPoints) / before.hitPoints) / count;
    rolled.disorder += (after.disorder - before.disorder) / count;
  }
  const expected = averageShot(start, rules, unit(start, '0-1') as Placed, { weapon, profile, target: before })!;
  return { rolled, expected };
}

describe('average of a shot', () => {
  it.each<[string, Parameters<typeof compare>]>([
    ['a tank from the front', [PANZER, 0, 'apcbc', { unitId: T34 }]],
    ['a tank from the side', [T34, 0, 'apcbc', { unitId: TIGER, angle: 90 }]],
    ['a heavy tank from the front', [T34, 0, 'apcbc', { unitId: TIGER }]],
    ['a damaged tank', [PANZER, 0, 'apcbc', { unitId: T34, hitPoints: 2, disorder: 3 }]],
    ['a tank in cover, which needs a second die', [PANZER, 0, 'apcbc', { unitId: T34 }, 24, [{ ...woods, kind: 'ruins' }]]],
    ['a gun, with armour-piercing ammunition', [PANZER, 0, 'apcbc', { unitId: PAK }]],
    ['the crew of a gun, with high explosive', [PANZER, 0, 'he', { unitId: PAK }]],
    ['infantry in the open, with high explosive', [PANZER, 0, 'he', { unitId: RIFLES }]],
    ['infantry in the open, with a machine gun', [GRENADIERS, 1, 'support', { unitId: RIFLES }]],
    ['infantry in cover, with saves', [GRENADIERS, 1, 'support', { unitId: RIFLES }, 20, [woods]]],
    ['disordered infantry', [GRENADIERS, 2, 'support', { unitId: RIFLES, disorder: 5, hitPoints: 3 }, 12]],
    ['a disorganised crew, with high explosive', [PANZER, 0, 'he', { unitId: PAK, disorder: 3, casualties: 1 }]],
    ['a truck, with light weapons', [GRENADIERS, 1, 'support', { unitId: 'soviet-union-zis-5' }]],
  ])('at %s is that of many rolls', (_, shot) => {
    const { rolled, expected } = compare(...shot);
    expect(Math.abs(expected.destroyed - rolled.destroyed)).toBeLessThan(0.025);
    expect(Math.abs(expected.lost - rolled.lost)).toBeLessThan(0.025);
    expect(Math.abs(expected.disorder - rolled.disorder)).toBeLessThan(0.08);
  });

  it('that cannot be made is nothing', () => {
    const battle = scene('combat', [{ unitId: GRENADIERS, side: 0, at: { x: 10, y: 24 } }, { unitId: TIGER, side: 1, at: { x: 30, y: 24 } }]);
    expect(averageShot(battle, rules, unit(battle, '0-1') as Placed, { weapon: 1, profile: 'support', target: unit(battle, '1-1') as Placed })).toBeUndefined();
  });

  it('counts what is left of the target', () => {
    const shot = (hitPoints: number) => compare(PANZER, 0, 'apcbc', { unitId: T34, hitPoints }).expected.destroyed;
    expect(shot(2)).toBeGreaterThan(shot(fullHitPoints(unit(scene('combat', [{ unitId: T34, side: 0, at: { x: 1, y: 1 } }]), '0-1'), rules)));
  });
});
