import { describe, expect, it } from 'vitest';
import { opponentLevels } from '../../../../src/data/opponent';
import { isRefusal, type Battle } from '../../../../src/domain/battle/types';
import { follows } from '../../../../src/domain/battle/orders';
import { createMind, decide, viewOf } from '../../../../src/domain/battle/opponent/decide';
import { GRENADIERS, PANZER, play, rules, scene, T34, TIGER, type Piece } from '../helpers';

const plan = { places: 10, answers: 8, answer: 1, next: 0.6, danger: 0.5, guess: 1, position: 1 };
const planner = () => createMind(rules, { ...opponentLevels.normal, plan });

const pieces: Piece[] = [
  { unitId: T34, side: 0, at: { x: 24, y: 18 } }, { unitId: T34, side: 0, at: { x: 24, y: 30 } },
  { unitId: TIGER, side: 1, at: { x: 44, y: 24 }, angle: 180 }, { unitId: GRENADIERS, side: 1, at: { x: 40, y: 32 } },
];

function playPhase(start: Battle, mind = planner()): Battle {
  let battle = start;
  while (battle.phase === start.phase) {
    const next = follows(battle, decide(viewOf(battle), mind), rules);
    if (isRefusal(next)) throw new Error(next.reason);
    battle = next;
  }
  return battle;
}

describe('a plan for the whole side', () => {
  it('is the same for the same battle, whatever its dice', () => {
    const places = [1, 987654].map((dice) => playPhase(scene('movement', pieces, [], dice)).units.map(({ at, angle }) => ({ at, angle })));
    expect(places[0]).toEqual(places[1]);
  });

  it('is made again when a unit is lost, also with some that have already moved', () => {
    const mind = planner();
    const battle = scene('movement', pieces);
    const moved = play(battle, { type: 'move', unit: '0-1', pace: 'tactical', path: [{ x: 24, y: 12 }] });
    decide(viewOf(moved), mind);
    const [before] = [...mind.plans.values()];
    const lost = { ...moved, units: moved.units.map((unit) => (unit.id === '1-2' ? { ...unit, status: 'destroyed' as const } : unit)) };
    decide(viewOf(lost), mind);
    const [after] = [...mind.plans.values()];
    expect(after).not.toBe(before);
    expect(after!.places['0-1']).toMatchObject({ at: { x: 24, y: 12 } });
  });

  it('has nothing to fear in the last turn', () => {
    const last = { ...scene('movement', [{ unitId: PANZER, side: 0, at: { x: 10, y: 24 } }, { unitId: TIGER, side: 1, at: { x: 60, y: 24 }, angle: 180 }]), playerTurn: 2 * rules.values.turns };
    expect(() => playPhase(last)).not.toThrow();
  });
});
