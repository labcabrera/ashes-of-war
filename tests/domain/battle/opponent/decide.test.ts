import { describe, expect, it } from 'vitest';
import opponentJson from '../../../../src/data/opponent.json';
import { opponentLevels } from '../../../../src/data/opponent';
import { presetMaps } from '../../../../src/data/maps';
import { distanceBetween, impactOn, sightBlocker, type Placed } from '../../../../src/domain/battle/field';
import { createBattle } from '../../../../src/domain/battle/force';
import { follows } from '../../../../src/domain/battle/orders';
import { createMind, decide, decidingSide, simplestOrder, viewOf } from '../../../../src/domain/battle/opponent/decide';
import { placeOf } from '../../../../src/domain/battle/opponent/places';
import { riskOf } from '../../../../src/domain/battle/opponent/posture';
import { opponentSchema } from '../../../../src/domain/battle/opponent/schema';
import { LEVELS, type Level } from '../../../../src/domain/battle/opponent/types';
import { isRefusal, type Battle, type Order } from '../../../../src/domain/battle/types';
import type { MapElement } from '../../../../src/domain/map/types';
import { catalogue, GRENADIERS, listOf, PAK, PANZER, play, RIFLES, rules, scene, SHERMAN, T34, TIGER, unit, type Piece } from '../helpers';

const mind = (level: Level = 'normal') => createMind(rules, opponentLevels[level]);
const ask = (battle: Battle, level?: Level) => decide(viewOf(battle), mind(level));

/** Follows the orders of the computer until its phase ends. */
function playPhase(start: Battle, level?: Level): { battle: Battle; orders: Order[] } {
  const orders: Order[] = [];
  let battle = start;
  const { phase, active } = start;
  while (battle.phase === phase && battle.active === active) {
    const order = ask(battle, level);
    orders.push(order);
    battle = play(battle, order);
    if (orders.length > 50) throw new Error('The phase does not end');
  }
  return { battle, orders };
}

it('weighs things with valid values, still a draft', () => {
  const { status, levels } = opponentSchema.parse(opponentJson);
  expect(status).toBe('draft');
  expect(Object.keys(levels)).toEqual(LEVELS);
});

describe('whole battles between computers', () => {
  it.each(presetMaps.map(({ id }, index) => [id, index] as const))('on %s only have valid orders, and end', (_, index) => {
    const map = { ...presetMaps[index]!, name: 'x', savedAt: '' };
    const armies = [listOf(PANZER, PAK, [GRENADIERS, 2], 'german-kompanietrupp'), listOf(T34, SHERMAN, [RIFLES, 2], 'soviet-union-heavy-mg-team')] as [ReturnType<typeof listOf>, ReturnType<typeof listOf>];
    let battle = createBattle({ id: `b${index}`, map, armies, dice: 50 + index, rulesetVersion: '1' }, catalogue);
    const minds = [mind('normal'), mind('easy')];
    const seen = new Set<string>();
    for (let orders = 0; battle.phase !== 'finished'; orders += 1) {
      if (orders > 1500) throw new Error('The battle does not end');
      const order = decide(viewOf(battle), minds[decidingSide(battle)]!);
      expect(['concede', 'placeAll']).not.toContain(order.type);
      expect(order).not.toHaveProperty('extras');
      expect(order).not.toHaveProperty('cover');
      const next = follows(battle, order, rules);
      if (isRefusal(next)) throw new Error(`${battle.phase}: ${JSON.stringify(order)} is refused: ${next.reason}`);
      seen.add(order.type);
      battle = next;
    }
    for (const type of ['chooseZone', 'place', 'move', 'shoot', 'next']) expect(seen, type).toContain(type);
    expect(battle.units.some(({ status }) => status === 'absent')).toBe(false);
  }, 60_000);
});

describe('what the computer knows', () => {
  const pieces: Piece[] = [
    { unitId: PANZER, side: 0, at: { x: 10, y: 24 } }, { unitId: GRENADIERS, side: 0, at: { x: 12, y: 30 } },
    { unitId: T34, side: 1, at: { x: 40, y: 24 } }, { unitId: RIFLES, side: 1, at: { x: 34, y: 30 } },
  ];

  it('does not include the dice to come', () => {
    expect(viewOf(scene('combat', pieces))).not.toHaveProperty('dice');
  });

  it.each(['movement', 'actions', 'combat'] as const)('gives the same decision with other dice, in the phase of %s', (phase) => {
    const [first, second] = [1, 987654].map((dice) => ask(scene(phase, pieces, [], dice), 'easy'));
    expect(first).toEqual(second);
  });

  it('does not depend on what it has thought before', () => {
    const known = mind();
    let battle = scene('movement', pieces);
    while (battle.phase === 'movement') {
      const order = decide(viewOf(battle), known);
      expect(ask(battle)).toEqual(order);
      battle = play(battle, order);
    }
  });
});

describe('shots of the computer', () => {
  it('finish a damaged tank before starting with another one', () => {
    const battle = scene('combat', [
      { unitId: PANZER, side: 0, at: { x: 10, y: 24 } },
      { unitId: T34, side: 1, at: { x: 34, y: 20 }, hitPoints: 2 }, { unitId: T34, side: 1, at: { x: 34, y: 28 } },
    ]);
    expect(ask(battle)).toMatchObject({ type: 'shoot', target: '1-1', profile: 'apcbc' });
  });

  it('use high explosive against infantry', () => {
    const battle = scene('combat', [{ unitId: 'german-stug-iii-g', side: 0, at: { x: 10, y: 24 } }, { unitId: RIFLES, side: 1, at: { x: 34, y: 24 } }]);
    const { orders } = playPhase({ ...battle });
    expect(orders).toContainEqual(expect.objectContaining({ type: 'shoot', weapon: 0, profile: 'he' }));
  });

  it('are not made when they do nothing, and something else is done', () => {
    const pieces: Piece[] = [{ unitId: 'german-mg42-team', side: 0, at: { x: 10, y: 24 }, disorder: 3, failedRecovery: 3, dugIn: true }, { unitId: TIGER, side: 1, at: { x: 34, y: 24 } }];
    expect(ask(scene('combat', pieces))).toEqual({ type: 'next' });
    expect(ask(scene('actions', pieces))).toEqual({ type: 'act', unit: '0-1', action: 'reorganise' });
  });

  it('are not lost for an action that is worth less', () => {
    const battle = scene('actions', [{ unitId: PANZER, side: 0, at: { x: 10, y: 24 } }, { unitId: T34, side: 1, at: { x: 34, y: 24 }, hitPoints: 2 }]);
    expect(ask(battle)).toEqual({ type: 'next' });
  });
});

describe('movements of the computer', () => {
  it('prefer, of two places with the same shot, the one that an enemy gun does not see', () => {
    // The truck is in the middle, and a building hides one side of the table from the Panther.
    const building: MapElement = { id: 'b', kind: 'building', x: 52, y: 14, width: 10, height: 4, angle: 0 };
    const battle = viewOf(scene('movement', [
      { unitId: T34, side: 0, at: { x: 36, y: 44 }, angle: 270 },
      { unitId: 'german-sd-kfz-10-4', side: 1, at: { x: 36, y: 24 } },
      // Its front is out of reach for the T-34, so it is no target.
      { unitId: 'german-panther-g', side: 1, at: { x: 52, y: 4 }, angle: 90 },
    ], [building]));
    const known = { ...mind(), view: battle };
    const tank = unit(battle as Battle, '0-1') as Placed;
    const [seen, hidden] = [{ x: 20, y: 24 }, { x: 52, y: 24 }].map((at) => {
      expect(sightBlocker(battle, rules, at, { x: 52, y: 4 })).toBe(at.x === 52 ? 'building' : undefined);
      return placeOf(known, battle, tank, at, 'tactical', opponentLevels.normal.threat).score;
    });
    expect(hidden).toBeGreaterThan(seen!);
  });

  it('look for the side of a heavy tank', () => {
    // It looks at another enemy, and its side is within reach.
    const battle = scene('movement', [
      { unitId: T34, side: 0, at: { x: 26, y: 24 } },
      { unitId: TIGER, side: 1, at: { x: 36, y: 14 }, angle: 180, shaken: true },
    ]);
    const { battle: after } = playPhase(battle);
    expect(impactOn(unit(after, '1-1') as Placed, unit(after, '0-1').at!, rules).facing).not.toBe('front');
  });

  it('turn a gun that stays towards its best target', () => {
    const battle = scene('movement', [{ unitId: PAK, side: 0, at: { x: 20, y: 24 }, angle: 0 }, { unitId: T34, side: 1, at: { x: 20, y: 4 } }]);
    expect(playPhase(battle).orders).toContainEqual({ type: 'turn', unit: '0-1', angle: 270 });
  });

  it('bring infantry closer when there is nothing in sight', () => {
    const blocks: MapElement = { id: 'b', kind: 'woods', x: 36, y: 24, width: 6, height: 46, angle: 0 };
    const battle = scene('movement', [{ unitId: GRENADIERS, side: 0, at: { x: 6, y: 24 } }, { unitId: RIFLES, side: 1, at: { x: 66, y: 24 } }], [blocks]);
    const { battle: after } = playPhase(battle);
    expect(distanceBetween(unit(after, '0-1').at!, { x: 66, y: 24 })).toBeLessThan(58);
  });
});

describe('deployment of the computer', () => {
  it('counts the shots of the enemies that are already on the table', () => {
    const known = mind();
    const battle = scene('deployment', [{ unitId: PANZER, side: 0, at: { x: 36, y: 42 }, angle: 270 }, { unitId: PAK, side: 1, at: { x: 36, y: 6 }, angle: 90 }]);
    const view = viewOf({ ...battle, playerTurn: 0 });
    const place = placeOf({ ...known, view }, view, unit(battle, '0-1') as Placed, { x: 36, y: 42 }, undefined, 1);
    expect(place.next).toBeGreaterThan(0);
    expect(place.threat).toBeGreaterThan(0);
  });
});

describe('posture', () => {
  it('takes more risks when it is losing near the end than when it is winning', () => {
    const at = { x: 1, y: 1 };
    const battle = (lost: 0 | 1): Battle => ({
      ...scene('movement', [{ unitId: T34, side: 0, at }, { unitId: T34, side: 0, at }, { unitId: T34, side: 1, at }, { unitId: T34, side: 1, at }].map((piece, index) =>
        ({ ...piece, status: index === lost * 2 ? 'destroyed' : 'ready' })) as Piece[]),
      playerTurn: 11,
    });
    const risk = (lost: 0 | 1) => riskOf({ ...mind(), view: viewOf(battle(lost)) }, 0);
    expect(risk(0)).toBeLessThan(opponentLevels.normal.threat);
    expect(risk(1)).toBeGreaterThan(opponentLevels.normal.threat);
  });
});

describe('answers of a unit on watch', () => {
  const passing = (target: string, more: Piece[] = []) => {
    const battle = { ...scene('movement', [{ unitId: target, side: 0, at: { x: 30, y: 24 } }, ...more, { unitId: PANZER, side: 1, at: { x: 50, y: 24 }, watching: true }]) };
    return play(battle, { type: 'move', unit: '0-1', pace: 'tactical', path: [{ x: 32, y: 24 }] });
  };

  it('shoot at what crosses their sight', () => {
    const battle = passing(T34);
    expect(decidingSide(battle)).toBe(1);
    expect(ask(battle)).toMatchObject({ type: 'react', unit: '1-1' });
  });

  it('wait when something much better has not moved yet', () => {
    const battle = passing('soviet-union-company-command', [{ unitId: T34, side: 0, at: { x: 34, y: 30 }, angle: 90, hitPoints: 1 }]);
    expect(ask(battle)).toEqual({ type: 'pass' });
  });
});

it('always has a simple order for when it cannot decide', () => {
  const map = { ...presetMaps[0]!, name: 'x', savedAt: '' };
  let battle = createBattle({ id: 'b', map, armies: [listOf(PANZER, GRENADIERS), listOf(T34, RIFLES)], dice: 3, rulesetVersion: '1' }, catalogue);
  for (let orders = 0; battle.phase !== 'finished'; orders += 1) {
    if (orders > 200) throw new Error('The battle does not end');
    battle = play(battle, simplestOrder(viewOf(battle)));
  }
  expect(battle.playerTurn).toBe(2 * rules.values.turns);
});
