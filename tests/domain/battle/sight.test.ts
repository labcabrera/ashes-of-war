import { describe, expect, it } from 'vitest';
import { coverOf, sightBlocker, type Placed } from '../../../src/domain/battle/field';
import { enemiesSeen, SIGHT_STEP, sightFrom, type SightArea } from '../../../src/domain/battle/sight';
import type { MapElement, Point } from '../../../src/domain/map/types';
import { GRENADIERS, T34, rules, scene, TIGER, unit } from './helpers';

const woods: MapElement = { id: 'w', kind: 'woods', x: 30, y: 24, width: 6, height: 6, angle: 0 };
const wall: MapElement = { id: 'm', kind: 'wall', points: [{ x: 20, y: 6 }, { x: 20, y: 14 }], width: 0.5 };
const from = { x: 10, y: 24 };
const battleWith = (...elements: MapElement[]) => scene('movement', [{ unitId: TIGER, side: 0, at: from }, { unitId: T34, side: 1, at: { x: 60, y: 40 } }], elements);
const seen = ({ columns, points }: SightArea, { x, y }: Point) => points[(y / SIGHT_STEP) * columns + x / SIGHT_STEP];

describe('what is seen from a place', () => {
  it('is the whole table without terrain', () => {
    const { columns, rows, points } = sightFrom(battleWith(), rules, from);
    expect([columns, rows]).toEqual([145, 97]);
    expect(new Set(points)).toEqual(new Set(['open']));
  });

  it('tells apart the open, cover and what is hidden', () => {
    const area = sightFrom(battleWith(woods, wall), rules, from);
    expect(seen(area, { x: 20, y: 24 })).toBe('open');
    // Inside the woods it is seen with cover, and behind them it is not.
    expect(seen(area, { x: 30, y: 24 })).toBe('cover');
    expect(seen(area, { x: 40, y: 24 })).toBe('hidden');
    // Beside a wall, only from the other side of it.
    expect(seen(area, { x: 20.5, y: 10 })).toBe('cover');
    expect(seen(area, { x: 18, y: 10 })).toBe('open');
  });

  it('counts the vehicles destroyed on the table', () => {
    const start = battleWith();
    const battle = { ...start, units: start.units.map((one) => (one.id === '1-1' ? { ...one, status: 'destroyed' as const } : one)) };
    expect(seen(sightFrom(battle, rules, from), { x: 60, y: 40 })).toBe('cover');
  });

  it('agrees with the rules of a shot at every point', () => {
    const battle = battleWith(woods, wall, { id: 'h', kind: 'building', x: 45, y: 12, width: 5, height: 4, angle: 30 });
    const target = unit(battle, '1-1') as Placed;
    const { columns, points } = sightFrom(battle, rules, from);
    points.forEach((sight, index) => {
      const at = { x: (index % columns) * SIGHT_STEP, y: Math.floor(index / columns) * SIGHT_STEP };
      expect(sight).toBe(sightBlocker(battle, rules, from, at) ? 'hidden' : coverOf(battle, rules, target, from, at) === 'none' ? 'open' : 'cover');
    });
  });
});

describe('the enemies that a unit sees', () => {
  const battle = scene('movement', [
    { unitId: TIGER, side: 0, at: from }, { unitId: TIGER, side: 0, at: { x: 10, y: 30 } },
    { unitId: T34, side: 1, at: { x: 40, y: 24 } }, { unitId: T34, side: 1, at: { x: 30, y: 10 } }, { unitId: GRENADIERS, side: 1, at: { x: 30, y: 24 } },
    { unitId: GRENADIERS, side: 1, at: { x: 20, y: 40 }, dugIn: true }, { unitId: T34, side: 1, at: { x: 20, y: 24 }, status: 'destroyed' },
  ], [woods]);

  /** By their places, since the ids follow the order of the list. */
  const seenFrom = (place: Point) => [...enemiesSeen(battle, rules, unit(battle, '0-1'), place)]
    .map(([id, sight]) => `${unit(battle, id).at!.x},${unit(battle, id).at!.y} ${sight}`).sort();

  it('leaves out its own side, what is hidden and what is destroyed', () => {
    expect(seenFrom(from)).toEqual(['20,40 cover', '30,10 open', '30,24 cover']);
  });

  it('changes with the place', () => {
    expect(seenFrom({ x: 40, y: 34 })).toContain('40,24 open');
  });
});
