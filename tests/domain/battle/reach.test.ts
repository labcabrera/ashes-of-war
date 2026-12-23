import { describe, expect, it } from 'vitest';
import { presetMaps } from '../../../src/data/maps';
import { distanceBetween, planMove, profileOf, walk, type Placed } from '../../../src/domain/battle/field';
import { reachOf, REACH_STEP } from '../../../src/domain/battle/reach';
import { isRefusal, type Battle } from '../../../src/domain/battle/types';
import type { MapElement } from '../../../src/domain/map/types';
import { GRENADIERS, RIFLES, rules, scene, T34, TIGER, unit } from './helpers';

const at = (x: number, y = 24) => ({ x, y });
const mover = (battle: Battle) => unit(battle, '0-1') as Placed;
const river: MapElement = { id: 'river', kind: 'river', width: 4, points: [{ x: 30, y: 0 }, { x: 30, y: 48 }] };
const bridge: MapElement = { id: 'bridge', kind: 'bridge', x: 30, y: 28, width: 6, height: 2, angle: 0 };
const house: MapElement = { id: 'house', kind: 'building', x: 24, y: 24, width: 3, height: 3, angle: 0 };

/** Where the unit ends when it is sent to a place. */
function endOf(battle: Battle, place: { x: number; y: number }, pace: 'tactical' | 'cruise' = 'tactical') {
  const route = reachOf(battle, rules, mover(battle), pace).routeTo(place);
  return route && walk(battle, rules, mover(battle), pace, route);
}

describe('zone where a unit can go', () => {
  it('is a circle in open ground, with straight ways', () => {
    const battle = scene('movement', [{ unitId: GRENADIERS, side: 0, at: at(36) }]);
    const speed = profileOf(mover(battle), rules).movement.tactical.crossCountry;
    const { used, columns, routeTo } = reachOf(battle, rules, mover(battle), 'tactical');
    used.forEach((cost, index) => {
      const distance = distanceBetween({ x: (index % columns) * REACH_STEP, y: Math.floor(index / columns) * REACH_STEP }, at(36));
      if (distance < speed + 0.5) expect(cost).toBeCloseTo(distance / speed, 5);
      else expect(cost).toBeGreaterThan(1);
    });
    expect(routeTo({ x: 38.3, y: 26.1 })).toEqual([{ x: 38.3, y: 26.1 }]);
  });

  it('takes a place just beyond it as its edge, and nothing farther', () => {
    const battle = scene('movement', [{ unitId: GRENADIERS, side: 0, at: at(36) }]);
    const speed = profileOf(mover(battle), rules).movement.tactical.crossCountry;
    expect(endOf(battle, at(36 + speed + 0.8))!.end.x).toBeGreaterThan(36 + speed - 0.6);
    expect(endOf(battle, at(36 + speed + 3))).toBeUndefined();
    expect(endOf(battle, at(-1))).toBeUndefined();
  });

  it('goes round a building and over a bridge', () => {
    const round = scene('movement', [{ unitId: TIGER, side: 0, at: at(20) }], [house]);
    const behind = endOf(round, at(27), 'cruise')!;
    expect(distanceBetween(behind.end, at(27))).toBeLessThan(0.05);
    expect(behind.distance).toBeGreaterThan(7.2);

    const crossing = (elements: MapElement[]) => endOf(scene('movement', [{ unitId: TIGER, side: 0, at: at(26, 26) }], elements), at(34, 28), 'cruise');
    expect(crossing([river])).toBeUndefined();
    expect(distanceBetween(crossing([river, bridge])!.end, at(34, 28))).toBeLessThan(0.05);
  });

  it('goes round the enemies but not the friends', () => {
    const blocked = scene('movement', [{ unitId: TIGER, side: 0, at: at(20) }, { unitId: T34, side: 1, at: at(24) }]);
    const { end, distance } = endOf(blocked, at(28), 'cruise')!;
    expect(distanceBetween(end, at(28))).toBeLessThan(0.05);
    expect(distance).toBeGreaterThan(8.1);
    const open = scene('movement', [{ unitId: TIGER, side: 0, at: at(20) }, { unitId: TIGER, side: 0, at: at(24) }]);
    expect(endOf(open, at(28), 'cruise')!.distance).toBeCloseTo(8, 1);
  });

  it('leaves out for a shaken unit what is closer to the enemies it sees', () => {
    const battle = scene('movement', [{ unitId: GRENADIERS, side: 0, at: at(20), shaken: true }, { unitId: RIFLES, side: 1, at: at(40) }]);
    const { mayEnd } = reachOf(battle, rules, mover(battle), 'tactical');
    expect([mayEnd(at(22)), mayEnd(at(18))]).toEqual([false, true]);
  });

  it('gives ways that really arrive, on every ready-made map', () => {
    let tried = 0;
    let short = 0;
    for (const map of presetMaps) {
      for (const unitId of [TIGER, GRENADIERS]) {
        for (let place = 0; place < 12; place += 1) {
          const from = { x: 6 + ((place * 17) % 60), y: 5 + ((place * 11) % 38) };
          const enemy = { x: from.x + 4, y: from.y + 3 };
          const battle = scene('movement', [{ unitId, side: 0, at: from }, { unitId: T34, side: 1, at: enemy }], map.elements);
          const { used, columns, routeTo } = reachOf(battle, rules, mover(battle), 'cruise');
          used.forEach((cost, index) => {
            if (cost > 0.97 || index % 37 !== 0) return;
            const target = { x: (index % columns) * REACH_STEP, y: Math.floor(index / columns) * REACH_STEP };
            if (distanceBetween(target, from) < 0.5) return;
            const plan = planMove(battle, rules, mover(battle), 'cruise', routeTo(target)!);
            tried += 1;
            // Beside an enemy it may not fit with its last facing.
            if (isRefusal(plan) ? plan.reason !== 'occupied' : distanceBetween(plan.end, target) > 0.3) short += 1;
          });
        }
      }
    }
    expect(tried).toBeGreaterThan(1000);
    expect(short / tried).toBeLessThan(0.01);
  });
});
