import { describe, expect, it } from 'vitest';
import { opponentLevels } from '../../../../src/data/opponent';
import { distanceBetween } from '../../../../src/domain/battle/field';
import { controlOf } from '../../../../src/domain/battle/objectives';
import { isRefusal, type Battle, type Objective } from '../../../../src/domain/battle/types';
import { follows } from '../../../../src/domain/battle/orders';
import { createMind, decide, viewOf } from '../../../../src/domain/battle/opponent/decide';
import { GRENADIERS, PANZER, play, RIFLES, rules, scene, T34, TIGER, type Piece } from '../helpers';

const planner = () => createMind(rules, opponentLevels.hard);
const last = 2 * rules.values.turns;
const [WEST, EAST]: Objective[] = [{ id: '1', x: 24, y: 24 }, { id: '2', x: 48, y: 24 }];

/** A battle with objectives, controlled by who is on them. */
function withObjectives(battle: Battle, objectives: Objective[], extra: Partial<Battle> = {}): Battle {
  const ready = { ...battle, objectives, ...extra };
  return { ...ready, held: objectives.map((objective) => controlOf(ready, rules, objective)) };
}

function playPhase(start: Battle, mind = planner()): Battle {
  let battle = start;
  while (battle.phase === start.phase) {
    const next = follows(battle, decide(viewOf(battle), mind), rules);
    if (isRefusal(next)) throw new Error(next.reason);
    battle = next;
  }
  return battle;
}

/** Units of a side that count for an objective. */
const on = (battle: Battle, side: 0 | 1, objective: Objective) =>
  battle.units.filter((one) => one.side === side && one.status === 'ready' && one.at && distanceBetween(one.at, objective) <= rules.values.objectives.range).length;

const pieces: Piece[] = [
  { unitId: T34, side: 0, at: { x: 24, y: 12 } }, { unitId: T34, side: 0, at: { x: 24, y: 36 } },
  { unitId: TIGER, side: 1, at: { x: 60, y: 24 }, angle: 180 }, { unitId: GRENADIERS, side: 1, at: { x: 56, y: 32 } },
];

describe('a plan for the whole side', () => {
  it('is the same for the same battle, whatever its dice', () => {
    const places = [1, 987654].map((dice) => playPhase(withObjectives(scene('movement', pieces, [], dice), [WEST, EAST])).units.map(({ at, angle }) => ({ at, angle })));
    expect(places[0]).toEqual(places[1]);
  });

  it('is the same after reloading in the middle of the turn', () => {
    const mind = planner();
    let battle = withObjectives(scene('movement', pieces), [WEST, EAST]);
    while (battle.phase === 'movement') {
      const order = decide(viewOf(battle), mind);
      expect(decide(viewOf(structuredClone(battle)), planner())).toEqual(order);
      battle = play(battle, order);
    }
  });

  it('sends two units when only one would tie', () => {
    const start = withObjectives(scene('movement', [
      { unitId: GRENADIERS, side: 0, at: { x: 14, y: 20 } }, { unitId: GRENADIERS, side: 0, at: { x: 14, y: 28 } }, { unitId: RIFLES, side: 1, at: { x: 29, y: 24 } },
    ]), [WEST], { playerTurn: last });
    expect(on(playPhase(start), 0, WEST)).toBe(2);
  });

  it('sends the units that are left to another objective', () => {
    const start = withObjectives(scene('movement', [
      { unitId: GRENADIERS, side: 0, at: { x: 24, y: 21 } }, { unitId: PANZER, side: 0, at: { x: 26, y: 27 } }, { unitId: RIFLES, side: 1, at: { x: 68, y: 6 } },
    ]), [WEST, EAST], { playerTurn: last - 5 });
    const end = playPhase(start);
    expect([WEST, EAST].map((objective) => on(end, 0, objective))).toEqual([1, 1]);
  });

  it('takes an objective in the last turn, whatever it could receive later', () => {
    const start = withObjectives(scene('movement', [
      { unitId: PANZER, side: 0, at: { x: 34, y: 24 } }, { unitId: TIGER, side: 1, at: { x: 68, y: 24 }, angle: 180 }, { unitId: TIGER, side: 1, at: { x: 68, y: 34 }, angle: 180 },
    ]), [EAST], { playerTurn: last });
    expect(on(playPhase(start), 0, EAST)).toBe(1);
  });

  it('is made again when a unit is destroyed while it moves', () => {
    const mind = planner();
    const start = withObjectives(scene('movement', [
      { unitId: GRENADIERS, side: 0, at: { x: 14, y: 20 } }, { unitId: GRENADIERS, side: 0, at: { x: 14, y: 28 } }, { unitId: RIFLES, side: 1, at: { x: 68, y: 6 } },
    ]), [WEST], { playerTurn: last });
    const order = decide(viewOf(start), mind);
    if (order.type !== 'move') throw new Error(order.type);
    const lost = play(start, order);
    const units = lost.units.map((one) => (one.id === order.unit ? { ...one, status: 'destroyed' as const } : one));
    // The other one takes its place.
    expect(on(playPhase({ ...lost, units }, mind), 0, WEST)).toBe(1);
  });

  it('shoots at the enemy that gives an objective to the rival', () => {
    for (const holder of ['1-1', '1-2']) {
      const [held, free] = [{ x: 44, y: 14 }, { x: 44, y: 34 }];
      const start = withObjectives(scene('combat', [
        { unitId: GRENADIERS, side: 0, at: { x: 24, y: 24 } },
        { unitId: RIFLES, side: 1, at: { x: 40, y: 18 }, angle: 180 }, { unitId: RIFLES, side: 1, at: { x: 40, y: 30 }, angle: 180 },
      ]), [{ id: '1', ...(holder === '1-1' ? held : free) }], { playerTurn: last });
      expect(decide(viewOf(start), planner())).toMatchObject({ type: 'shoot', target: holder });
    }
  });

  it('also plays a battle saved without objectives', () => {
    const start = { ...scene('movement', pieces), objectives: undefined, held: undefined };
    expect(() => playPhase(start)).not.toThrow();
  });
});
