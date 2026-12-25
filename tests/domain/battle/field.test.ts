import { describe, expect, it } from 'vitest';
import { companiesById } from '../../../src/data/catalogue';
import { addCompany, addUnit, createArmy, fillSlot } from '../../../src/domain/army/edit';
import type { Army } from '../../../src/domain/army/types';
import { createBattle, muster } from '../../../src/domain/battle/force';
import { coverOf, impactOn, sightBlocker, unitsUnder, walk, type Placed } from '../../../src/domain/battle/field';
import type { MapElement } from '../../../src/domain/map/types';
import { presetMaps } from '../../../src/data/maps';
import { catalogue, GRENADIERS, listOf, PAK, PANZER, play, reasonFor, RIFLES, rules, scene, T34, TIGER, unit } from './helpers';

const area = (kind: 'woods' | 'building' | 'wall' | 'bridge' | 'hill', x: number, y: number, width: number, height: number, angle = 0): MapElement =>
  ({ id: `${kind}-${x}-${y}`, kind, x, y, width, height, angle });
const river: MapElement = { id: 'river', kind: 'river', width: 4, points: [{ x: 30, y: 0 }, { x: 30, y: 48 }] };
const road: MapElement = { id: 'road', kind: 'road', width: 2, points: [{ x: 0, y: 24 }, { x: 72, y: 24 }] };
const at = (x: number, y = 24) => ({ x, y });

describe('forces', () => {
  it('make one piece of each unit and leave out those that cannot fight yet', () => {
    const { units, leftOut, cost } = muster(
      listOf([GRENADIERS, 2], T34, 'german-medium-mortar-team', 'german-ju-87', 'german-sanitatsunteroffizier', 'german-hummel', 'german-stuh-42', 'gone'),
      catalogue,
    );
    expect(units.map(({ unit: { id } }) => id)).toEqual([GRENADIERS, GRENADIERS, T34, 'german-stuh-42']);
    expect(leftOut.map(({ reason }) => reason)).toEqual(['indirect', 'aircraft', 'medic', 'indirect', 'unknown']);
    expect(cost).toBe(units.reduce((total, member) => total + member.unit.cost, 0));
  });

  it('have the HQ ability by the place of each unit in its company', () => {
    const whole = { units: rules.units, companies: companiesById };
    const hq = 'german-kompanietrupp';
    const infantry = addCompany(addCompany(createArmy('german', { name: 'Force', pointBudget: 1000 }, 'companies'), companiesById.get('german-infantry-company')), companiesById.get('german-tank-company'));
    const slot = (army: Army, slotId: string) => army.nodes.find((node) => node.slotId === slotId)!.id;
    let army = fillSlot(infantry, { parentId: slot(infantry, 'rifle-sections'), slotId: 'section-command-stand' }, hq, whole);
    army = fillSlot(army, { parentId: slot(army, 'rifle-sections'), slotId: 'rifle-squads' }, GRENADIERS, whole);
    army = fillSlot(army, { parentId: slot(army, 'tank-platoons'), slotId: 'platoon-tanks' }, TIGER, whole);
    const tanks = army.nodes.filter(({ slotId }) => slotId === 'company-hq')[1]!.id;
    army = fillSlot(army, { parentId: tanks, slotId: 'command-tank' }, TIGER, whole);
    const free = addCompany(army);
    army = addUnit(free, free.nodes.at(-1)!.id, hq, whole);
    const { units } = createBattle({ id: 'b', map: { ...presetMaps[0]!, name: '', savedAt: '' }, armies: [army, listOf(T34)], dice: 1, rulesetVersion: '1' }, whole);
    const posts = units.filter(({ side }) => side === 0).map(({ unitId, command }) => [unitId, command]);
    expect(posts).toEqual([[hq, 'section'], [hq, undefined], [GRENADIERS, undefined], [TIGER, 'company'], [TIGER, undefined]]);
    // A unit that does not fit in the place does not have it.
    const wrong = fillSlot(infantry, { parentId: slot(infantry, 'company-hq'), slotId: 'company-command-stand' }, 'german-mg42-team', whole);
    expect(muster(wrong, whole).units).toEqual([{ unit: rules.units.get('german-mg42-team') }]);
  });

  const start = (a: ReturnType<typeof listOf>, b: ReturnType<typeof listOf>, map = presetMaps[0]!, dice = 1) =>
    createBattle({ id: 'b', map: { ...map, name: map.id, savedAt: '' }, armies: [a, b], dice, rulesetVersion: '1' }, catalogue);

  it('roll for the initiative until there is no tie, and its side chooses the zone', () => {
    const won = [0, 0];
    let ties = 0;
    for (let dice = 0; dice < 600; dice += 1) {
      const battle = play(start(listOf(T34), listOf(T34), presetMaps[0], dice), { type: 'next' });
      const [event] = battle.log;
      if (event?.type !== 'initiative') throw new Error('No roll');
      const [a, b] = event.rolls[event.rolls.length - 1]!;
      expect(battle).toMatchObject({ phase: 'zone', first: a > b ? 0 : 1, active: a > b ? 0 : 1 });
      expect(event.rolls.slice(0, -1).every(([x, y]) => x === y)).toBe(true);
      won[battle.first]! += 1;
      if (event.rolls.length > 1) ties += 1;
    }
    expect(Math.abs(won[0]! - won[1]!)).toBeLessThan(90);
    expect(ties).toBeGreaterThan(50);

    const rolled = play(start(listOf(T34), listOf(T34)), { type: 'next' });
    expect(reasonFor(rolled, { type: 'next' })).toBe('phase');
    const side = rolled.active;
    const other = side === 0 ? 1 : 0;
    const zoneOf = (zone: 0 | 1) => play(rolled, { type: 'chooseZone', zone }).map.zones[side];
    expect([zoneOf(0), zoneOf(1)]).toEqual(rolled.map.zones);
    const [kept, exchanged] = [side, other].map((zone) => play(rolled, { type: 'chooseZone', zone: zone as 0 | 1 }));
    expect(exchanged!.units.map(({ angle }) => angle)).toEqual(kept!.units.map(({ angle }) => (angle + 180) % 360));
  });

  /** Side 0 has the initiative and the first zone. */
  const deploying = (a: ReturnType<typeof listOf>, b: ReturnType<typeof listOf>, map?: (typeof presetMaps)[number]) =>
    ({ ...start(a, b, map), phase: 'deployment' as const, first: 0 as const, active: 0 as const });

  it('are deployed one by one, by turns, until only one side has units left', () => {
    let battle = deploying(listOf([GRENADIERS, 4]), listOf(T34, RIFLES));
    const sides: number[] = [];
    while (battle.phase === 'deployment') {
      sides.push(battle.active);
      expect(reasonFor(battle, { type: 'next' })).toBe('unplaced');
      battle = play(battle, { type: 'autoPlace' }, { type: 'next' }) as typeof battle;
    }
    expect(sides).toEqual([0, 1, 0, 1, 0, 0]);
    expect(battle).toMatchObject({ phase: 'command', active: 0, playerTurn: 1, deploying: undefined });
  });

  it('can change the unit of their go until they confirm it', () => {
    const battle = deploying(listOf(TIGER, GRENADIERS), listOf(T34));
    const [zone] = battle.map.zones;
    const inside = { x: zone.x + 10, y: zone.y + 5 };
    const put = (id: string, place = inside) => ({ type: 'place', unit: id, at: place, angle: 90 }) as const;
    expect(reasonFor(battle, put('0-1', at(36, 24)))).toBe('zone');
    expect(reasonFor(battle, put('1-1'))).toBe('side');
    const placed = play(battle, put('0-1'), put('0-1', { x: inside.x + 5, y: inside.y }));
    expect(placed).toMatchObject({ active: 0, deploying: '0-1' });
    // Another unit takes its go, and even its place.
    const changed = play(placed, put('0-2', unit(placed, '0-1').at));
    expect(changed.deploying).toBe('0-2');
    expect(unit(changed, '0-1').at).toBeUndefined();
    const passed = play(changed, { type: 'next' });
    expect(passed.active).toBe(1);
    const back = play(passed, { type: 'autoPlace' }, { type: 'next' });
    expect(reasonFor(back, put('0-2'))).toBe('deployed');
  });

  it('are deployed whole automatically on every map, without overlapping', () => {
    for (const map of presetMaps) {
      const battle = play(deploying(listOf([GRENADIERS, 9], [TIGER, 3], PAK), listOf([RIFLES, 12], [T34, 6]), map), { type: 'placeAll' });
      expect(battle.phase).toBe('deployment');
      expect(battle.units.every((member) => member.at), map.id).toBe(true);
      expect(battle.units.filter((member) => unitsUnder(battle, rules, member, member.at!, member.angle).length > 0), map.id).toEqual([]);
      expect(play(battle, { type: 'next' })).toMatchObject({ phase: 'command', active: 0, playerTurn: 1 });
    }
  });

  it('leave out what does not fit in a full zone', () => {
    const map = { ...presetMaps[0]!, elements: [], zones: [{ x: 0, y: 0, width: 6, height: 6 }, { x: 0, y: 30, width: 72, height: 12 }] } as (typeof presetMaps)[number];
    const battle = play(deploying(listOf([T34, 20]), listOf(T34), map), { type: 'placeAll' });
    expect(battle.units.filter(({ status }) => status === 'absent').length).toBeGreaterThan(10);
    expect(battle.units.some(({ status, at: place }) => status === 'ready' && !place)).toBe(false);
  });
});

describe('movement', () => {
  it('leaves the unit looking where it went, from 0 to 359 degrees', () => {
    const battle = scene('movement', [{ unitId: TIGER, side: 0, at: at(20), angle: 90 }]);
    const angleTo = (x: number, y: number) => unit(play(battle, { type: 'move', unit: '0-1', pace: 'tactical', path: [{ x, y }] }), '0-1').angle;
    expect([angleTo(24, 23.99), angleTo(24, 24), angleTo(20, 20), angleTo(16, 24)]).toEqual([0, 0, 270, 180]);
  });

  const walkOf = (elements: MapElement[], unitId: string, x: number, others: Parameters<typeof scene>[1] = []) => {
    const battle = scene('movement', [{ unitId, side: 0, at: at(10) }, ...others], elements);
    return walk(battle, rules, unit(battle, '0-1') as Placed, 'tactical', [at(x)]);
  };

  it('uses the part of each terrain', () => {
    // 8 inches in the open and 4 in the wood that starts 4 inches ahead.
    const speeds = rules.units.get(RIFLES)!.movement.tactical;
    expect(speeds).toMatchObject({ crossCountry: 8, rough: 4 });
    expect(walkOf([area('building', 19, 24, 10, 10)], RIFLES, 40).end.x).toBeCloseTo(16, 1);
    expect(walkOf([], RIFLES, 40)).toMatchObject({ used: 1, distance: 8, stoppedBy: 'reach' });
    expect(walkOf([road], RIFLES, 40).distance).toBeCloseTo(speeds.road, 1);
    expect(walkOf([], RIFLES, 13)).toMatchObject({ end: at(13), stoppedBy: undefined });
  });

  it('stops at a river, and crosses it by a bridge', () => {
    const near = (elements: MapElement[]) => {
      const battle = scene('movement', [{ unitId: T34, side: 0, at: at(26) }], elements);
      return walk(battle, rules, unit(battle, '0-1') as Placed, 'cruise', [at(36)]);
    };
    expect(near([river])).toMatchObject({ stoppedBy: 'impassable' });
    expect(near([river]).end.x).toBeLessThan(28);
    expect(near([river, area('bridge', 30, 24, 6, 3)])).toMatchObject({ end: at(36), stoppedBy: undefined });
  });

  it('does not leave the table or cross enemies, but crosses friends', () => {
    const battle = scene('movement', [{ unitId: T34, side: 0, at: at(2) }]);
    expect(walk(battle, rules, unit(battle, '0-1') as Placed, 'tactical', [at(-5)])).toMatchObject({ stoppedBy: 'edge' });
    expect(walkOf([], T34, 20, [{ unitId: TIGER, side: 1, at: at(15) }]).stoppedBy).toBe('enemy');
    expect(walkOf([], T34, 20, [{ unitId: TIGER, side: 0, at: at(15) }]).stoppedBy).not.toBe('enemy');
  });

  it('follows the rules of pace', () => {
    const battle = scene('movement', [
      { unitId: T34, side: 0, at: at(10) }, { unitId: RIFLES, side: 0, at: at(10, 10) }, { unitId: PAK, side: 0, at: at(10, 40) }, { unitId: TIGER, side: 0, at: at(16) },
    ]);
    const move = (id: string, pace: 'tactical' | 'cruise' | 'dash', x: number, y: number) => ({ type: 'move', unit: id, pace, path: [at(x, y)] }) as const;
    expect(reasonFor(battle, move('0-1', 'dash', 30, 24))).toBe('dashStart');
    expect(reasonFor(battle, move('0-1', 'tactical', 16, 24))).toBe('occupied');
    expect(reasonFor(battle, move('0-3', 'tactical', 12, 40))).toBe('immobile');
    const moved = play(battle, move('0-1', 'tactical', 10, 30), move('0-2', 'dash', 40, 10));
    expect(unit(moved, '0-1')).toMatchObject({ angle: 90, pace: 'tactical' });
    expect(unit(moved, '0-2').disorder).toBe(1);
    expect(reasonFor(moved, move('0-1', 'tactical', 10, 34))).toBe('moved');
    // The battle given is never changed.
    expect(unit(battle, '0-1').at).toEqual(at(10));
    expect(unit(battle, '0-1').pace).toBeUndefined();
  });

  it('keeps shaken and disorganised units away from the enemies they see', () => {
    const pieces = [{ unitId: RIFLES, side: 0, at: at(10), shaken: true }, { unitId: TIGER, side: 1, at: at(40) }] as const;
    const forward = { type: 'move', unit: '0-1', pace: 'tactical', path: [at(14)] } as const;
    expect(reasonFor(scene('movement', [...pieces]), forward)).toBe('closer');
    expect(reasonFor(scene('movement', [...pieces]), { ...forward, path: [at(6)] })).toBeUndefined();
    expect(reasonFor(scene('movement', [...pieces], [area('building', 25, 24, 4, 4)]), forward)).toBeUndefined();
  });
});

describe('sight and cover', () => {
  const battle = (elements: MapElement[], extra: Partial<Placed> = {}) =>
    scene('combat', [{ unitId: PANZER, side: 0, at: at(10) }, { unitId: RIFLES, side: 1, at: at(40), ...extra }], elements);
  const cover = (elements: MapElement[], extra?: Partial<Placed>) => {
    const current = battle(elements, extra);
    return coverOf(current, rules, unit(current, '1-1') as Placed, at(10));
  };

  it('is cut by what is between, but not by the terrain of either unit', () => {
    const blocker = (...elements: MapElement[]) => sightBlocker(battle(elements), rules, at(10), at(40));
    expect(blocker(area('building', 25, 24, 4, 4))).toBe('building');
    expect(blocker(area('building', 25, 27.5, 4, 4))).toBeUndefined();
    expect(blocker(area('building', 25, 27, 6, 2, 60))).toBe('building');
    expect(blocker(area('woods', 25, 24, 60, 20))).toBeUndefined();
    expect(blocker(area('woods', 40, 24, 8, 8))).toBeUndefined();
    expect(blocker(area('wall', 25, 24, 1, 10))).toBeUndefined();
  });

  it('comes from the best terrain at the target or beside it', () => {
    expect(cover([])).toBe('none');
    expect(cover([area('wall', 39, 24, 0.5, 6)])).toBe('light');
    expect(cover([area('wall', 36, 24, 0.5, 6)])).toBe('none');
    expect(cover([area('wall', 41, 24, 0.5, 6)])).toBe('none');
    expect(cover([area('wall', 39, 24, 0.5, 6), area('building', 40, 24, 5, 5)])).toBe('heavy');
  });

  it('improves by digging in, up to heavy', () => {
    expect(cover([], { dugIn: true })).toBe('light');
    expect(cover([area('woods', 40, 24, 8, 8)], { dugIn: true })).toBe('heavy');
    expect(cover([area('building', 40, 24, 5, 5)], { dugIn: true })).toBe('heavy');
  });
});

it('finds the side of a turned vehicle that a shot reaches', () => {
  const battle = scene('combat', [{ unitId: PANZER, side: 0, at: at(36), angle: 90 }]);
  const impact = (x: number, y: number) => impactOn(unit(battle, '0-1') as Placed, at(x, y), rules);
  expect(impact(36, 40)).toEqual({ facing: 'front', angle: expect.closeTo(0) as number });
  expect(impact(36, 4).facing).toBe('rear');
  expect(impact(60, 24)).toEqual({ facing: 'side', angle: expect.closeTo(0) as number });
  expect(impact(10, 24).facing).toBe('side');
  expect(impact(48, 36)).toEqual({ facing: 'side', angle: expect.closeTo(45) as number });
});

it('a battle keeps the names of the players', () => {
  const [a, b] = [{ ...listOf(T34), player: 'Ana' }, listOf(T34)];
  const map = { ...presetMaps[0]!, name: 'x', savedAt: '' };
  expect(createBattle({ id: 'b', map, armies: [a, b], dice: 1, rulesetVersion: '1' }, catalogue).forces.map(({ player }) => player)).toEqual(['Ana', undefined]);
});
