import { expect, it } from 'vitest';
import { lastMove } from '../../../src/domain/battle/history';
import type { Battle, Order } from '../../../src/domain/battle/types';
import { GRENADIERS, play, scene, T34, TIGER, unit } from './helpers';

const start = scene('movement', [
  { unitId: TIGER, side: 0, at: { x: 10, y: 10 } },
  { unitId: GRENADIERS, side: 0, at: { x: 10, y: 30 } },
  { unitId: T34, side: 1, at: { x: 60, y: 40 } },
]);
const move = (id: string, x: number, y: number): Order => ({ type: 'move', unit: id, pace: 'tactical', path: [{ x, y }] });
const turn = (id: string, angle: number): Order => ({ type: 'turn', unit: id, angle });

function after(...orders: Order[]): [Battle[], Battle] {
  const history: Battle[] = [];
  let battle = start;
  for (const order of orders) {
    history.push(battle);
    battle = play(battle, order);
  }
  return [history, battle];
}

it('is that of the last unit that has moved, whatever has been turned since', () => {
  expect(lastMove(...after())).toBeUndefined();
  expect(lastMove(...after(turn('0-1', 90)))).toBeUndefined();
  expect(lastMove(...after(move('0-1', 16, 10), turn('0-1', 90)))?.unit).toBe('0-1');
  expect(lastMove(...after(move('0-1', 16, 10), move('0-2', 13, 30)))?.unit).toBe('0-2');
});

it('takes back the unit with its turns, and nothing else', () => {
  const found = lastMove(...after(turn('0-1', 45), move('0-1', 16, 10), turn('0-2', 270), turn('0-1', 180)))!;
  expect(unit(found.before, '0-1')).toMatchObject({ at: { x: 10, y: 10 }, angle: 45 });
  expect(unit(found.before, '0-1').pace).toBeUndefined();
  expect(unit(found.before, '0-2').angle).toBe(270);
  expect(found.history).toEqual([start]);
  expect(found.before.log).toEqual(start.log);
});

it('goes back to the unit that moved before', () => {
  const found = lastMove(...after(move('0-1', 16, 10), move('0-2', 13, 30)))!;
  expect(lastMove(found.history, found.before)?.unit).toBe('0-1');
});

it('cannot be undone in other phases, nor while the enemy decides', () => {
  const [history, battle] = after(move('0-1', 16, 10));
  expect(lastMove(history, { ...battle, phase: 'actions' })).toBeUndefined();
  expect(lastMove(history, { ...battle, reaction: { target: '0-1', watchers: [] } })).toBeUndefined();
  expect(lastMove([], battle)).toBeUndefined();
});

it('infantry can be turned too', () => {
  expect(unit(play(start, turn('0-2', -90)), '0-2').angle).toBe(270);
});
