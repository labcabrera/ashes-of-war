import { describe, expect, it } from 'vitest';
import { aimAt, aimsOf, fireAll, type Aims } from '../../../src/domain/battle/aims';
import type { Placed } from '../../../src/domain/battle/field';
import { bestMode, fireModes } from '../../../src/domain/battle/fire';
import { isRefusal, type Battle } from '../../../src/domain/battle/types';
import { GRENADIERS, RIFLES, rules, scene, T34, TIGER, unit, until } from './helpers';

const placed = (battle: Battle, id: string) => unit(battle, id) as Placed;
const aim = (battle: Battle, aims: Aims, weapon: number, target: string, by = '0-1'): Aims => {
  const next = aimAt(battle, rules, placed(battle, by), aims, weapon, placed(battle, target));
  if (isRefusal(next)) throw new Error(next.reason);
  return next as Aims;
};
const tiger = (dice = 1, extra = {}) => scene('combat', [
  { unitId: TIGER, side: 0, at: { x: 20, y: 24 } },
  { unitId: T34, side: 1, at: { x: 44, y: 24 }, ...extra },
  { unitId: RIFLES, side: 1, at: { x: 36, y: 28 } },
], [], dice);

describe('targets of the weapons', () => {
  it('start empty, and each weapon has its own', () => {
    const battle = tiger();
    const none = aimsOf(battle, rules, placed(battle, '0-1'), {});
    expect(none.length).toBeGreaterThan(1);
    expect(none.every(({ target, shot, problem }) => !target && !shot && !problem)).toBe(true);
    const aims = aim(battle, aim(battle, {}, 0, '1-1'), 1, '1-2');
    expect(aimsOf(battle, rules, placed(battle, '0-1'), aims).slice(0, 2).map(({ target }) => target?.id)).toEqual(['1-1', '1-2']);
    // Nothing has happened yet.
    expect(battle.log).toEqual([]);
  });

  it('are refused with the reason when the weapon can do nothing', () => {
    const battle = tiger();
    expect(aimAt(battle, rules, placed(battle, '0-1'), {}, 1, placed(battle, '1-1'))).toEqual({ reason: 'harmless' });
    const behind = { ...battle, units: battle.units.map((other) => (other.id === '0-1' ? { ...other, angle: 180 } : other)) };
    expect(isRefusal(aimAt(behind, rules, placed(behind, '0-1'), {}, 0, placed(behind, '1-1')) as never)).toBe(false);
  });

  it('take the first way of shooting that is possible, and tell the best chance', () => {
    const battle = tiger();
    const [gun] = aimsOf(battle, rules, placed(battle, '0-1'), aim(battle, {}, 0, '1-1'));
    const modes = fireModes(battle, rules, placed(battle, '0-1'), { weapon: 0, target: placed(battle, '1-1') });
    expect(modes.length).toBeGreaterThan(1);
    expect(gun!.profile.id).toBe(modes[0]!.profile.id);
    expect(gun!.chance).toBe(Math.max(...modes.map(({ shot }) => (isRefusal(shot) ? 0 : shot.chance))));
    // Without that ammunition, the next one.
    const used = { ...battle, units: battle.units.map((other) => (other.id === '0-1' ? { ...other, used: { '0:apcr': 99 } } : other)) };
    const later = fireModes(used, rules, placed(used, '0-1'), { weapon: 0, target: placed(used, '1-1') });
    expect(later.find(({ profile }) => profile.id === 'apcr')?.shot).toEqual({ reason: 'ammunition' });
    expect(bestMode(later)?.profile.id).not.toBe('apcr');
  });

  it('are shot at one after another, and only once', () => {
    const battle = tiger();
    const aims = aim(battle, aim(battle, {}, 0, '1-1'), 1, '1-2');
    const after = fireAll(battle, rules, '0-1', aims);
    expect(after.log.flatMap((event) => (event.type === 'shot' ? [event.target] : []))).toEqual(['1-1', '1-2']);
    expect(unit(after, '0-1').fired).toEqual([0, 1]);
    expect(aimsOf(after, rules, placed(after, '0-1'), aims).slice(0, 2).map(({ problem }) => problem?.reason)).toEqual(['fired', 'fired']);
    expect(fireAll(after, rules, '0-1', aims)).toBe(after);
  });

  it('are left without a shot when another weapon destroys them', () => {
    const squad = (dice: number) => scene('combat', [
      { unitId: GRENADIERS, side: 0, at: { x: 20, y: 24 } },
      { unitId: RIFLES, side: 1, at: { x: 26, y: 24 }, hitPoints: 1, disorder: 6 },
      { unitId: RIFLES, side: 1, at: { x: 26, y: 30 } },
    ], [], dice);
    const start = squad(1);
    const aims = aim(start, aim(start, {}, 0, '1-1'), 1, '1-1');
    const after = fireAll(until((dice) => {
      const battle = squad(dice);
      return unit(fireAll(battle, rules, '0-1', { 0: aims[0]! }), '1-1').status === 'destroyed' ? battle : { ...battle, log: [{ type: 'phase' } as never] };
    }, ({ log }) => log.length === 0), rules, '0-1', aims);
    expect(unit(after, '0-1').fired).toEqual([0]);
    expect(aimsOf(after, rules, placed(after, '0-1'), aims)[1]).toMatchObject({ target: undefined, problem: undefined });
  });

  it('wait while the enemy on watch decides', () => {
    const battle = tiger(1, { watching: true });
    const aims = aim(battle, aim(battle, {}, 0, '1-2'), 1, '1-2');
    const after = fireAll(battle, rules, '0-1', aims);
    expect(after.reaction?.watchers.map(({ unit: id }) => id)).toEqual(['1-1']);
    expect(unit(after, '0-1').fired).toEqual([0]);
    expect(aimsOf({ ...after, reaction: undefined }, rules, placed(after, '0-1'), aims)[1]!.target?.id).toBe('1-2');
  });
});
