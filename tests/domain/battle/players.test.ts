import { describe, expect, it } from 'vitest';
import { ROLL_KINDS, RollNeeded, type RollKind } from '../../../src/domain/battle/dice';
import { createBattle } from '../../../src/domain/battle/force';
import { followsWith } from '../../../src/domain/battle/orders';
import { computerOf, computerSideOf, handOver, rollerOf } from '../../../src/domain/battle/players';
import type { Battle, Order, Side } from '../../../src/domain/battle/types';
import { presetMaps } from '../../../src/data/maps';
import { catalogue, GRENADIERS, listOf, play, RIFLES, rules, scene, T34, TIGER } from './helpers';

/** Who rolls each kind of group that an order asks for, over many dice. */
function rollersOf(battle: Battle, order: Order) {
  const rollers = new Map<RollKind, Set<Side>>();
  for (let dice = 1; dice < 400; dice += 1) {
    const rolled: number[][] = [];
    for (;;) {
      const next = followsWith({ ...battle, dice }, order, rules, rolled);
      if (!(next instanceof RollNeeded)) break;
      const { kind, dice: group } = next.request;
      const sides = rollers.get(kind) ?? new Set<Side>();
      group.forEach((die) => sides.add(rollerOf(battle, order, kind, die)));
      rollers.set(kind, sides);
      rolled.push(next.random);
    }
  }
  return Object.fromEntries([...rollers].map(([kind, sides]) => [kind, [...sides]]));
}

describe('whose each die is', () => {
  const at = [{ x: 10, y: 20 }, { x: 18, y: 20 }] as const;
  const found = {
    ...rollersOf(scene('combat', [{ unitId: GRENADIERS, side: 0, at: at[0] }, { unitId: RIFLES, side: 1, at: { x: 24, y: 20 }, dugIn: true }]), { type: 'shoot', unit: '0-1', weapon: 1, profile: 'support', target: '1-1', cover: 'heavy' }),
  };

  it('in an attack on infantry, the target rolls its checks and saves', () => {
    expect(found).toMatchObject({ shot: [0], suppression: [1], save: [1] });
  });

  it('in an attack on a vehicle, who shoots rolls the penetration and the damage', () => {
    const rollers = rollersOf(scene('combat', [{ unitId: T34, side: 0, at: at[0] }, { unitId: TIGER, side: 1, at: { x: 30, y: 20 }, angle: 90 }]), { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1' });
    for (const [kind, sides] of Object.entries(rollers)) expect(sides, kind).toEqual([kind === 'resilience' ? 1 : 0]);
    expect(rollers).toHaveProperty('penetration');
  });

  it('in the answer of a unit on watch, who shoots is the other side', () => {
    const battle = play(
      scene('movement', [{ unitId: RIFLES, side: 0, at: { x: 26, y: 20 } }, { unitId: GRENADIERS, side: 1, at: at[1], watching: true }]),
      { type: 'move', unit: '0-1', pace: 'tactical', path: [{ x: 25, y: 20 }] },
    );
    expect(rollersOf(battle, { type: 'react', unit: '1-1', weapon: 1, profile: 'support' })).toMatchObject({ shot: [1], suppression: [0] });
  });

  it('each side rolls its morale, its recovery and its die of the initiative', () => {
    const battle = scene('combat', [{ unitId: T34, side: 0, at: at[0] }, { unitId: RIFLES, side: 1, at: { x: 40, y: 20 }, disorder: 3, alarmed: true }]);
    expect(rollersOf(battle, { type: 'next' })).toEqual({ morale: [1], recover: [1] });
    const map = { ...presetMaps[0]!, name: 'x', savedAt: '' };
    const start = createBattle({ id: 'b', map, armies: [listOf(TIGER), listOf(T34)], dice: 1, rulesetVersion: '1' }, catalogue);
    expect(rollersOf(start, { type: 'next' })).toEqual({ initiative: [0, 1] });
  });

  it('knows every kind of roll', () => {
    const battle = scene('combat', [{ unitId: T34, side: 0, at: at[0] }, { unitId: TIGER, side: 1, at: at[1] }]);
    const order: Order = { type: 'shoot', unit: '1-1', weapon: 0, profile: 'x', target: '0-1' };
    const ofTarget = ROLL_KINDS.filter((kind) => rollerOf(battle, order, kind, { unit: '0-1' }) === 0);
    expect(ofTarget).toEqual(['suppression', 'save', 'resilience']);
  });
});

describe('who plays each side', () => {
  const map = { ...presetMaps[0]!, name: 'x', savedAt: '' };
  const start = createBattle({ id: 'b', map, armies: [listOf(TIGER), listOf(T34)], computers: [undefined, 'easy'], dice: 1, rulesetVersion: '1' }, catalogue);

  it('a side can be of the computer, taken over and given back', () => {
    expect([computerOf(start, 0), computerOf(start, 1), computerSideOf(start)]).toEqual([undefined, { level: 'easy' }, 1]);
    const taken = handOver(start);
    expect([computerOf(taken, 1), computerSideOf(taken)]).toEqual([undefined, 1]);
    expect(handOver(taken)).toEqual(start);
  });

  it('a person concedes in the turn of the computer', () => {
    expect(play({ ...start, active: 1 }, { type: 'concede', side: 0 }).result).toMatchObject({ winner: 1, conceded: 0 });
  });
});
