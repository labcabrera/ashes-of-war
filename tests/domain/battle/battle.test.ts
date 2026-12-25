import { describe, expect, it } from 'vitest';
import { presetMaps } from '../../../src/data/maps';
import { chanceOf, diceFrom, openTotal } from '../../../src/domain/battle/dice';
import { groundAt, type Placed } from '../../../src/domain/battle/field';
import { countersOf, extrasFor, isMachineGun, planShot, shotsOf, type Shot } from '../../../src/domain/battle/fire';
import { createBattle } from '../../../src/domain/battle/force';
import { follows } from '../../../src/domain/battle/orders';
import { battleValuesSchema } from '../../../src/domain/battle/schema';
import { ACTIONS, isRefusal, type Battle, type BattleEvent, type BattleUnit, type Order } from '../../../src/domain/battle/types';
import battleJson from '../../../src/data/battle.json';
import { PACES } from '../../../src/domain/types';
import type { MapElement } from '../../../src/domain/map/types';
import { catalogue, type Piece, GRENADIERS, listOf, PAK, PANZER, play, reasonFor, RIFLES, rules, scene, SHERMAN, STUG, T34, TIGER, unit, until, rollWith } from './helpers';

const at = (x: number, y = 24) => ({ x, y });
const MAIN = 0;
const last = <T extends BattleEvent['type']>(battle: Battle, type: T) =>
  [...battle.log].reverse().find((event) => event.type === type) as Extract<BattleEvent, { type: T }>;
const shotOf = (battle: Battle, weapon = MAIN, profile = 'apcbc', target = '1-1') =>
  planShot(battle, rules, unit(battle, '0-1') as Placed, { weapon, profile, target: unit(battle, target) as Placed });
const modifiers = (battle: Battle, ...rest: [number?, string?]) =>
  Object.fromEntries((shotOf(battle, ...rest) as Shot).modifiers.map(({ key, value }) => [key, value]));

it('has valid values, marked as draft', () => {
  expect(battleValuesSchema.parse(battleJson).status).toBe('draft');
});

describe('dice', () => {
  it('repeat the same rolls from the same state', () => {
    const rolls = (state: number) => { const dice = diceFrom(state); return Array.from({ length: 50 }, () => dice.roll()); };
    expect(rolls(7)).toEqual(rolls(7));
    expect(rolls(7)).not.toEqual(rolls(8));
    expect(new Set(rolls(7))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
  });

  it('agree with the chance shown', () => {
    const dice = diceFrom(3);
    const rolls = Array.from({ length: 60000 }, () => {
      const roll = [dice.roll()];
      if (roll[0] === 6) roll.push(dice.roll());
      return roll;
    });
    expect([6, 7, 8, 13].map((need) => Math.round(chanceOf(need) * 216))).toEqual([36, 30, 30, 0]);
    for (const need of [-1, 2, 5, 6, 7, 9, 12, 13]) {
      const share = rolls.filter((roll) => roll[0] !== 1 && openTotal(roll) >= need).length / rolls.length;
      expect(Math.abs(share - chanceOf(need)), String(need)).toBeLessThan(0.01);
    }
  });
});

describe('roll to hit', () => {
  const duel = (own: Partial<BattleUnit> = {}, enemy: Partial<BattleUnit> = {}, elements: MapElement[] = []) =>
    scene('combat', [{ unitId: PANZER, side: 0, at: at(10), ...own }, { unitId: T34, side: 1, at: at(40), ...enemy }], elements);
  const hill: MapElement = { id: 'h', kind: 'hill', x: 10, y: 24, width: 6, height: 6, angle: 0 };

  it('adds every modifier', () => {
    expect(modifiers(duel())).toEqual({ ballistic: 2 });
    expect((shotOf(duel()) as Shot)).toMatchObject({ need: 4, shots: 1, chance: 3 / 6 });
    expect(modifiers(duel({}, { at: at(71) }))).toEqual({ ballistic: 2, distance: -2 });
    expect(modifiers(duel({ pace: 'tactical', disorder: 3 }))).toEqual({ ballistic: 2, pace: -2, disorder: -2 });
    expect(modifiers(duel({ pace: 'cruise' }))).toMatchObject({ pace: -4 });
    expect(modifiers(duel({ aimTurn: 1 }))).toEqual({ ballistic: 2, aim: 2 });
    expect(modifiers(duel({ aimTurn: 1 }, { pace: 'tactical' }))).toEqual({ ballistic: 2 });
    expect(modifiers(duel({}, {}, [hill]))).toEqual({ ballistic: 2, raised: 1 });
    expect(modifiers(duel({}, { unitId: RIFLES, pace: 'dash' }))).toEqual({ ballistic: 2, exposed: 4 });
    expect(modifiers(duel({}, {}, [{ ...hill, kind: 'ruins', x: 40 }]))).toEqual({ ballistic: 2, cover: -4 });
  });

  it('is never completed by a 1, also after a 6', () => {
    const shoot = (enemy: Partial<BattleUnit>, elements: MapElement[], ...rolls: number[]) => {
      const asked: Array<number | undefined> = [];
      const { battle } = rollWith(duel({}, { angle: 0, ...enemy }, elements), { type: 'shoot', unit: '0-1', weapon: MAIN, profile: 'apcbc', target: '1-1' }, ({ request: { kind, dice }, random }) => {
        if (kind !== 'shot' && kind !== 'again') return random;
        asked.push(dice[0]!.need);
        // The second shot of sustained fire always misses.
        return dice.map((_, index) => (index === 0 ? rolls.shift()! : 1));
      });
      const { toHit, hits } = last(battle, 'shot');
      return { toHit, hits, asked };
    };
    const ruins: MapElement = { ...hill, kind: 'ruins', x: 40 };
    expect(shotOf(duel({}, {}, [ruins]))).toMatchObject({ need: 8, chance: 5 / 36 });
    expect(shoot({}, [ruins], 6, 1).hits).toBe(0);
    expect(shoot({}, [ruins], 6, 2).hits).toBe(1);
    // Here the 6 was already enough.
    expect(shoot({}, [], 6, 1).hits).toBe(1);
  });

  it('is refused with a reason', () => {
    const reason = (battle: Battle, ...rest: [number?, string?]) => { const shot = shotOf(battle, ...rest); return isRefusal(shot) ? shot : undefined; };
    expect(reason(duel({ pace: 'dash' }))?.reason).toBe('dashed');
    expect(reason(duel({ shaken: true }))?.reason).toBe('shaken');
    expect(reason(duel({ disorder: 6 }))?.reason).toBe('disordered');
    expect(reason(duel({ action: 'aim' }))?.reason).toBe('acted');
    expect(reason(duel({ fired: [0] }))?.reason).toBe('fired');
    expect(reason(duel(), 1, 'support')?.reason).toBe('harmless');
    expect(reason(duel({}, {}, [{ ...hill, kind: 'building', x: 25 }]))).toEqual({ reason: 'sight', by: 'building' });
    // The hull gun only points forward, and the turret turns.
    expect(reason(duel({ angle: 60 }))).toBeUndefined();
    expect(reason(duel({ unitId: STUG, angle: 40 }))).toBeUndefined();
    expect(reason(duel({ unitId: STUG, angle: 60 }))?.reason).toBe('arc');
    expect(reason(duel({ unitId: PAK, angle: 60 }))?.reason).toBe('arc');
  });
});

describe('armour', () => {
  const shot = (from: { x: number; y: number }, target: string, shooter = T34) => (dice: number) => {
    const battle = scene('combat', [{ unitId: shooter, side: 0, at: from }, { unitId: target, side: 1, at: at(36), angle: 180 }], [], dice);
    return play(battle, { type: 'shoot', unit: '0-1', weapon: MAIN, profile: 'apcbc', target: '1-1' });
  };

  const strike = (target: Pick<Piece, 'unitId'>, first: number, ...rest: number[][]) => {
    const groups = [[first], ...rest];
    return rollWith(scene('combat', [{ unitId: T34, side: 0, at: at(12) }, { side: 1, at: at(36), angle: 180, ...target }]), { type: 'shoot', unit: '0-1', weapon: MAIN, profile: 'apcbc', target: '1-1' }, () => groups.shift()!);
  };

  it('of a Tiger I is only gone through from the front with a good die', () => {
    // Penetration 6 with a margin of 2, against 10.
    const stopped = strike({ unitId: TIGER }, 5, [5], [3]);
    expect(stopped.requests.map(({ kind }) => kind)).toEqual(['shot', 'penetration', 'resilience']);
    expect(stopped.requests[1]!.dice).toEqual([expect.objectContaining({ goal: 11, need: 6 })]);
    expect(last(stopped.battle, 'armour')).toMatchObject({ facing: 'front', penetration: 6, margin: 2, armour: 10, die: { roll: 5, modifier: -3 }, check: { roll: 3 } });
    const through = strike({ unitId: TIGER }, 5, [6], [6], [5]);
    expect(through.requests.map(({ kind }) => kind)).toEqual(['shot', 'penetration', 'damage', 'lost']);
    expect(last(through.battle, 'armour').damage).toBeDefined();
  });

  it('that is too thick is never gone through', () => {
    const { requests } = strike({ unitId: 'german-panther-g' }, 5, [6], [3]);
    expect(requests.map(({ kind }) => kind)).toEqual(['shot', 'penetration', 'resilience']);
  });

  it('that does not exist needs no die', () => {
    const { requests, battle } = strike({ unitId: 'german-sd-kfz-10-4' }, 5, [1], [1]);
    expect(requests.map(({ kind }) => kind)).not.toContain('penetration');
    expect(last(battle, 'armour').die).toBeUndefined();
    expect(last(battle, 'armour').damage).toBeDefined();
  });

  it('costs one point of organisation when it stops the shot and the check fails', () => {
    const battle = until(shot(at(12), TIGER), ({ log }) => log.some((event) => event.type === 'armour' && event.check !== undefined && event.check.roll < 3));
    expect(unit(battle, '1-1')).toMatchObject({ disorder: 1, hitPoints: 11 });
  });

  it.each([
    ['superficial', 0, 6, 1, [1]],
    ['normal', 7, 10, 2, [2, 3, 4]],
    ['critical', 11, Infinity, 3, [4, 5, 6, 7, 8, 9]],
  ])('gives %s damage', (_, from, to, disorder, losses) => {
    const battles = Array.from({ length: 1500 }, (__, dice) => shot(at(12), TIGER, 'soviet-union-t-34-85')(dice));
    const damages = battles.map((battle) => battle.log.find((event) => event.type === 'armour')?.damage).filter((damage) => damage && damage.total >= from && damage.total <= to);
    expect([...new Set(damages.map((damage) => damage!.lost))].sort()).toEqual(losses);
    expect(damages.every((damage) => damage!.disorder === disorder && !damage!.destroys && Boolean(damage!.isCritical) === (from > 10))).toBe(true);
  });

  /** A Tiger I goes through the side of a target by far: the hit is critical, and its hit points are rolled. */
  const critical = (target: Partial<Piece> & { unitId: string }, lost: number) => rollWith(
    scene('combat', [{ unitId: TIGER, side: 0, at: at(12) }, { side: 1, at: at(36), angle: 90, ...target }]),
    { type: 'shoot', unit: '0-1', weapon: MAIN, profile: 'apcbc', target: '1-1' },
    ({ request: { kind } }) => [kind === 'shot' ? 4 : kind === 'lost' ? lost : 6],
  );

  it('that is gone through by far rolls the hit points of a critical hit', () => {
    const { requests, battle } = critical({ unitId: TIGER }, 6);
    expect(requests.map(({ kind }) => kind)).toEqual(['shot', 'penetration', 'damage', 'lost']);
    expect(requests.at(-1)!.dice).toEqual([{ unit: '1-1', bonus: 3, parts: [{ key: 'critical', value: 3 }] }]);
    expect(last(battle, 'armour').damage).toMatchObject({ lost: 9, disorder: 3, isCritical: true });
    expect(unit(battle, '1-1')).toMatchObject({ status: 'ready', hitPoints: 2, disorder: 3 });
  });

  it('is only destroyed without hit points left', () => {
    expect(unit(critical({ unitId: T34 }, 3).battle, '1-1')).toMatchObject({ status: 'ready', hitPoints: 1 });
    expect(unit(critical({ unitId: T34 }, 4).battle, '1-1').status).toBe('destroyed');
  });

  it('does not lose more than 6 points of organisation', () => {
    expect(unit(critical({ unitId: TIGER, disorder: 5 }, 1).battle, '1-1').disorder).toBe(6);
  });

  it('that is barely gone through loses a fixed hit point, without rolling it', () => {
    const { requests, battle } = strike({ unitId: TIGER }, 5, [6], [1]);
    expect(requests.map(({ kind }) => kind)).toEqual(['shot', 'penetration', 'damage']);
    expect(unit(battle, '1-1')).toMatchObject({ hitPoints: 10, disorder: 1 });
  });

  it('leaves a wreck that is rough ground with cover', () => {
    const battle = until(shot(at(12), T34, TIGER), ({ units }) => units.some(({ status }) => status === 'destroyed'));
    expect(groundAt(battle, rules, at(36))).toEqual({ movement: 'rough', cover: 'light', blocksSight: false });
    expect(battle).toMatchObject({ phase: 'finished', result: { winner: 0, destroyed: [rules.units.get(T34)!.cost, 0] } });
  });

  it('takes one hit point for each light hit from a vehicle without it', () => {
    const truck = until(
      (dice) => play(
        scene('combat', [{ unitId: GRENADIERS, side: 0, at: at(20) }, { unitId: 'soviet-union-zis-5', side: 1, at: at(36) }], [], dice),
        { type: 'shoot', unit: '0-1', weapon: 1, profile: 'support', target: '1-1' },
      ),
      ({ log }) => log.some((event) => event.type === 'light' && event.lost === 2),
    );
    expect(unit(truck, '1-1').hitPoints).toBe(2);
  });
});

describe('infantry and crews', () => {
  const fire = (target: string, weapon: number, profile: string, shooter: string, extra: Partial<BattleUnit> = {}) => (dice: number) =>
    play(
      scene('combat', [{ unitId: shooter, side: 0, at: at(12) }, { unitId: target, side: 1, at: at(30), ...extra }], [], dice),
      { type: 'shoot', unit: '0-1', weapon, profile, target: '1-1' },
    );
  const rifles = fire(RIFLES, 2, 'support', GRENADIERS);
  const checked = (rolls: number[]) => (battle: Battle) => JSON.stringify(last(battle, 'check')?.rolls) === JSON.stringify(rolls);

  it('lose organisation, and hit points only with a 1 when they are already disorganised', () => {
    expect(unit(until(rifles, checked([2])), '1-1')).toMatchObject({ disorder: 1, hitPoints: 6 });
    expect(unit(until(rifles, checked([1])), '1-1')).toMatchObject({ disorder: 3, hitPoints: 6, bloodied: false });
    expect(unit(until(rifles, checked([3])), '1-1')).toMatchObject({ disorder: 0, hitPoints: 6 });
    const after = (disorder: number, rolls: number[]) => unit(until(fire(RIFLES, 2, 'support', GRENADIERS, { disorder }), checked(rolls)), '1-1');
    expect(after(6, [2])).toMatchObject({ disorder: 6, hitPoints: 6 });
    expect(after(5, [1])).toMatchObject({ disorder: 6, hitPoints: 5, bloodied: true });
    expect(after(3, [1])).toMatchObject({ disorder: 6, hitPoints: 5 });
    expect(after(2, [1])).toMatchObject({ disorder: 5, hitPoints: 6 });
    // The points of the first check count for the second one.
    expect(after(0, [1, 1])).toMatchObject({ disorder: 6, hitPoints: 5 });
    expect(after(2, [2, 1])).toMatchObject({ disorder: 6, hitPoints: 5 });
  });

  it('make several checks against high explosive', () => {
    const shell = until(fire(RIFLES, MAIN, 'he', 'german-panther-g'), ({ log }) => log.some(({ type }) => type === 'check'));
    expect(last(shell, 'check')).toMatchObject({ suppression: -2, rolls: [expect.any(Number), expect.any(Number)] });
  });

  it('shoot less when they are weakened, except their machine guns', () => {
    const battle = scene('combat', [{ unitId: GRENADIERS, side: 0, at: at(12), hitPoints: 3 }]);
    const shots = (index: number) => {
      const { id } = rules.units.get(GRENADIERS)!.weapons![index]!;
      return shotsOf(unit(battle, '0-1'), rules, index, rules.weapons.get(id)!.profiles.find((profile) => profile.id === 'support')!);
    };
    expect([shots(1), shots(2)]).toEqual([6, 4]);
    const guns = [...rules.weapons.values()].filter((weapon) => isMachineGun(weapon, rules)).map(({ id }) => id).sort();
    expect(guns).toEqual([
      'german-mg-13', 'german-mg-34-42', 'german-mg-37t', 'soviet-union-dp', 'soviet-union-dt', 'soviet-union-maxim-m1910',
      'united-states-browning-m1919', 'united-states-browning-m2hb',
    ]);
  });

  it('abandon a gun with their third casualty, and armour-piercing shells break it', () => {
    const crew = until(fire(PAK, 2, 'support', GRENADIERS, { casualties: 2, disorder: 3 }), ({ log }) => log.some(({ type }) => type === 'lost'));
    expect(unit(crew, '1-1')).toMatchObject({ status: 'destroyed', casualties: 3, hitPoints: 8 });
    const shell = until(fire(PAK, MAIN, 'apcbc', PANZER), ({ log }) => log.some(({ type }) => type === 'armour'));
    expect(unit(shell, '1-1').hitPoints).toBeLessThan(8);
  });
});

describe('infantry in the open and in cover', () => {
  const [WOODS, RUINS, TRENCH] = (['woods', 'ruins', 'trench'] as const).map((kind): MapElement => ({ id: kind, kind, x: 36, y: 24, width: 6, height: 6, angle: 0 })) as [MapElement, MapElement, MapElement];
  const PPSH = 'soviet-union-assault-squad';
  const facing = (target: Partial<BattleUnit> & { unitId: string }, element?: MapElement, shooter: string = GRENADIERS, x = 12) =>
    scene('combat', [{ unitId: shooter, side: 0, at: at(x) }, { side: 1, at: at(36), ...target }], element && [element]);
  const [RIFLE, GUN] = [2, 1];

  it('changes the bonus with the weapon and its way of shooting', () => {
    const squad = facing({ unitId: RIFLES });
    expect(modifiers(squad, RIFLE, 'support')).toEqual({ ballistic: 2, open: 2 });
    expect(modifiers(squad, GUN, 'support-high')).toEqual({ ballistic: -2, open: 5 });
    expect(shotOf(squad, GUN, 'support-high')).toMatchObject({ need: 5 });
    expect(modifiers(squad, GUN, 'support')).toEqual({ ballistic: 0, open: 5 });
    expect(modifiers(squad, GUN, 'precision')).toEqual({ ballistic: 1, open: 2 });
    expect(modifiers(facing({ unitId: GRENADIERS }, undefined, PPSH, 30), 0, 'saturation')).toEqual({ ballistic: 0, open: 2 });
  });

  const need = (battle: Battle, weapon: number, profile: string) => (shotOf(battle, weapon, profile) as Shot).need;

  it('needs the same in the open as when the to-hit of infantry was 7', () => {
    for (const [pace, needs] of [[undefined, [4, 5, 3, 5, 6]], ['dash', [2, 5, 3, 3, 4]]] as const) {
      const squad = facing({ unitId: RIFLES, pace });
      expect([
        need(squad, RIFLE, 'support'), need(squad, GUN, 'support-high'), need(squad, GUN, 'support'), need(squad, GUN, 'precision'),
        need(facing({ unitId: GRENADIERS, pace }, undefined, PPSH, 30), 0, 'saturation'),
      ]).toEqual(needs);
    }
  });

  it.each([
    ['light', WOODS, [8, 8, 9], [6, 6, 7]], ['heavy', RUINS, [10, 8, 11], [8, 6, 9]], ['fortified', TRENCH, [12, 10, undefined], [10, 8, 11]],
  ])('makes a gun easier to hit than a squad in %s cover', (_, element, squad, gun) => {
    const needs = (unitId: string) => ([[RIFLE, 'support'], [GUN, 'support'], [GUN, 'precision']] as const)
      .map(([weapon, profile]) => need(facing({ unitId }, element), weapon, profile));
    expect(needs(RIFLES)).toEqual(squad);
    expect(needs(PAK)).toEqual(gun);
  });

  it('gives only the highest bonus to infantry that dashes', () => {
    const squad = facing({ unitId: RIFLES, pace: 'dash' });
    expect(modifiers(squad, RIFLE, 'support')).toEqual({ ballistic: 2, exposed: 4 });
    expect(modifiers(squad, GUN, 'support')).toEqual({ ballistic: 0, open: 5 });
    expect(modifiers(facing({ unitId: RIFLES, pace: 'dash' }, WOODS), GUN, 'support')).toEqual({ ballistic: 0, exposed: 4 });
  });

  it('is not for crews, vehicles nor infantry that has dug in', () => {
    expect(modifiers(facing({ unitId: PAK }), GUN, 'support')).toEqual({ ballistic: 0 });
    expect(modifiers(facing({ unitId: 'soviet-union-zis-5' }), GUN, 'support')).toEqual({ ballistic: 0 });
    expect(modifiers(facing({ unitId: RIFLES, dugIn: true }), RIFLE, 'support')).toEqual({ ballistic: 2, cover: -2 });
    expect(modifiers(facing({ unitId: RIFLES, dugIn: true }), GUN, 'support')).toEqual({ ballistic: 0 });
  });

  it('lets automatic fire reach into the cover of infantry and crews, but not of vehicles', () => {
    for (const unitId of [RIFLES, PAK]) {
      expect(modifiers(facing({ unitId }, WOODS), GUN, 'support')).toEqual({ ballistic: 0 });
      expect(modifiers(facing({ unitId }, RUINS), GUN, 'support')).toEqual({ ballistic: 0 });
      expect(modifiers(facing({ unitId }, TRENCH), GUN, 'support')).toEqual({ ballistic: 0, cover: -2 });
      expect(modifiers(facing({ unitId }, RUINS), GUN, 'precision')).toEqual({ ballistic: 1, cover: -4 });
      expect(modifiers(facing({ unitId }, RUINS), RIFLE, 'support')).toEqual({ ballistic: 2, cover: -4 });
    }
    expect(modifiers(facing({ unitId: 'soviet-union-zis-5' }, RUINS), GUN, 'support')).toEqual({ ballistic: 0, cover: -4 });
  });

  it('does not let players add the exposed target to a bonus for being in the open', () => {
    const options = (battle: Battle) => extrasFor((shotOf(battle, RIFLE, 'support') as Shot).modifiers, unit(battle, '1-1'), rules);
    expect(options(facing({ unitId: RIFLES }))).not.toContain('exposed');
    expect(options(facing({ unitId: RIFLES }, WOODS))).toContain('exposed');
  });

  /** Everything hits, and the dice of the checks and the saves are those given. */
  const attack = (battle: Battle, weapon: number, profile: string, checks: number, saves: number) => {
    // Two 6 and a 5 reach any need of these tests.
    const again = [6];
    return rollWith(battle, { type: 'shoot', unit: '0-1', weapon, profile, target: '1-1' }, ({ request: { kind, dice } }) => {
      const value = kind === 'again' ? again.pop() ?? 5 : ({ suppression: checks, save: saves } as Record<string, number>)[kind] ?? 6;
      return dice.map(() => value);
    });
  };
  const savesOf = ({ requests }: ReturnType<typeof attack>) => requests.filter(({ kind }) => kind === 'save').map(({ dice }) => [dice.length, dice[0]!.need]);

  it('saves casualties, but not organisation, in one step', () => {
    const saved = attack(facing({ unitId: RIFLES }, WOODS), GUN, 'precision', 1, 3);
    // The first of the three checks finds the squad intact.
    expect(savesOf(saved)).toEqual([[2, 3]]);
    expect(unit(saved.battle, '1-1')).toMatchObject({ hitPoints: 6, disorder: 6, casualties: 0, bloodied: false });
    expect(last(saved.battle, 'check')).toMatchObject({ disorder: 6, casualties: 0, saves: { rolls: [3, 3], need: 3 } });
    const lost = attack(facing({ unitId: RIFLES }, WOODS), GUN, 'precision', 1, 2);
    expect(unit(lost.battle, '1-1')).toMatchObject({ hitPoints: 4, disorder: 6 });
  });

  it.each([
    ['woods', WOODS, 3, 4], ['ruins', RUINS, 2, 3], ['a trench', TRENCH, 2, 3],
  ])('needs more against explosives in %s', (_, element, light, explosive) => {
    expect(savesOf(attack(facing({ unitId: RIFLES }, element), GUN, 'support', 1, 6))[0]![1]).toBe(light);
    expect(savesOf(attack(facing({ unitId: RIFLES }, element, PANZER), MAIN, 'he', 1, 6))[0]![1]).toBe(explosive);
    expect(savesOf(attack(facing({ unitId: PAK }, element, PANZER), MAIN, 'he', 1, 6))[0]![1]).toBe(explosive);
  });

  it('has no saves in the open, at close range nor without casualties', () => {
    expect(savesOf(attack(facing({ unitId: RIFLES }), GUN, 'precision', 1, 6))).toEqual([]);
    expect(savesOf(attack(facing({ unitId: RIFLES }, RUINS, GRENADIERS, 28), GUN, 'precision', 1, 6))).toEqual([]);
    expect(savesOf(attack(facing({ unitId: RIFLES }, RUINS, GRENADIERS, 27.9), GUN, 'precision', 1, 6))).toHaveLength(1);
    const checked = attack(facing({ unitId: RIFLES }, RUINS), GUN, 'support', 2, 6);
    expect(savesOf(checked)).toEqual([]);
    expect(last(checked.battle, 'check')).not.toHaveProperty('saves');
  });

  it('stops when the unit is lost, with saves that are not used', () => {
    const { battle, requests } = attack(facing({ unitId: RIFLES, hitPoints: 1, disorder: 5 }, WOODS), GUN, 'precision', 1, 1);
    expect(requests.find(({ kind }) => kind === 'save')!.dice).toHaveLength(3);
    expect(last(battle, 'check')).toMatchObject({ rolls: [1], casualties: 1, saves: { rolls: [1] } });
    expect(unit(battle, '1-1')).toMatchObject({ status: 'destroyed', hitPoints: 0 });
  });
});

describe('command phase', () => {
  /** Side 1 ends its turn, so side 0 checks. */
  const start = (own: Partial<BattleUnit>, others: Parameters<typeof scene>[1] = []) => (dice: number) => play(
    { ...scene('combat', [{ unitId: RIFLES, side: 0, at: at(20), ...own }, ...others, { unitId: TIGER, side: 1, at: at(60) }], [], dice), active: 1 as const, playerTurn: 2 },
    { type: 'next' },
  );
  const result = (value: string) => ({ log }: Battle) => log.some((event) => event.type === 'morale' && event.result === value);

  it.each([
    ['casualties with half of its hit points', { hitPoints: 3, bloodied: true, disorder: 3 }, true],
    ['casualties with more', { hitPoints: 4, bloodied: true, disorder: 2 }, false],
    ['half of its hit points since long ago', { hitPoints: 3, disorder: 3 }, false],
    ['no organisation left', { disorder: 6 }, true],
    ['a friend lost nearby', { alarmed: true }, true],
  ])('checks the morale with %s', (_, own, checks) => {
    expect(start(own)(1).log.some(({ type }) => type === 'morale')).toBe(checks);
  });

  it('shakes a unit that fails, and makes it flee if it fails again', () => {
    expect(unit(until(start({ alarmed: true }), result('shaken')), '0-1')).toMatchObject({ shaken: true, status: 'ready', alarmed: false });
    expect(unit(until(start({ alarmed: true, shaken: true }), result('steady')), '0-1').shaken).toBe(false);
    expect(unit(start({ shaken: true })(1), '0-1').shaken).toBe(false);
    const friends = [{ unitId: T34, side: 0, at: at(26) }, { unitId: T34, side: 0, at: at(20, 40) }] as Parameters<typeof scene>[1];
    const fled = until(start({ disorder: 6, shaken: true }, friends), result('fled'));
    expect(fled.units.map(({ status, alarmed }) => [status, alarmed])).toEqual([['fled', false], ['ready', true], ['ready', false], ['ready', false]]);
  });

  it('leaves a determined unit without organisation on the table, unable to shoot', () => {
    const battle = until(start({ disorder: 6, hitPoints: 1 }), result('steady'));
    const steady = play(battle, { type: 'next' }, { type: 'next' }, { type: 'next' });
    expect(unit(steady, '0-1')).toMatchObject({ shaken: false, status: 'ready' });
    expect(unit(steady, '0-1').disorder).toBeGreaterThanOrEqual(5);
  });

  it('recovers organisation, but not below the casualties', () => {
    const recovered = until(start({ disorder: 5, hitPoints: 3 }), ({ log }) => log.some((event) => event.type === 'recover' && event.rolls.every((roll) => roll >= 4)));
    expect(unit(recovered, '0-1').disorder).toBe(3);
  });

  it.each([[1, 1], [2, 1], [3, 2], [4, 2], [5, 3], [6, 3]])('rolls for %i points lost %i recovery dice', (disorder, count) => {
    const battle = until(start({ disorder }), ({ log }) => log.some(({ type }) => type === 'recover'));
    expect(last(battle, 'recover').rolls).toHaveLength(count);
  });
});

describe('actions', () => {
  const pieces = (own: Partial<BattleUnit> = {}) => [{ unitId: PANZER, side: 0, at: at(10), ...own }, { unitId: T34, side: 1, at: at(40, 40), angle: 270 }] as Parameters<typeof scene>[1];
  const act = (action: (typeof ACTIONS)[number]) => ({ type: 'act', unit: '0-1', action }) as const;

  it('replace shooting', () => {
    const battle = play(scene('actions', pieces()), act('aim'), { type: 'next' });
    expect(reasonFor(battle, { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1' })).toBe('acted');
    expect(unit(battle, '0-1').aimTurn).toBe(3);
  });

  it('are refused when they make no sense', () => {
    expect(reasonFor(scene('actions', pieces({ pace: 'tactical' })), act('watch'))).toBe('mustStay');
    expect(reasonFor(scene('actions', pieces({ shaken: true })), act('watch'))).toBe('shaken');
    expect(reasonFor(scene('actions', pieces({ shaken: true })), act('aim'))).toBeUndefined();
    expect(reasonFor(scene('actions', pieces()), act('digIn'))).toBe('infantryOnly');
    expect(reasonFor(scene('actions', pieces()), act('reorganise'))).toBe('nothingToRecover');
    expect(reasonFor(scene('movement', pieces()), act('aim'))).toBe('phase');
  });

  it('repeat the failed recovery rolls', () => {
    const battle = play(scene('actions', pieces({ disorder: 4, failedRecovery: 3 })), act('reorganise'));
    expect(last(battle, 'recover').rolls).toHaveLength(3);
  });

  it('let a unit on watch shoot at a tank seen only in the middle of its path', () => {
    const building = (x: number): MapElement => ({ id: `b${x}`, kind: 'building', x, y: 24, width: 6, height: 6, angle: 0 });
    // Two houses with a street between them, seen from the south.
    const watch = play(
      scene('actions', [{ unitId: PANZER, side: 0, at: at(36, 40), angle: 270 }, { unitId: T34, side: 1, at: at(31, 18), angle: 0 }], [building(31), building(41)]),
      act('watch'), { type: 'next' }, { type: 'next' }, { type: 'next' },
    );
    const move = { type: 'move', unit: '1-1', pace: 'cruise', path: [at(41, 18)] } as const;
    const moved = play(watch, move);
    expect(unit(moved, '1-1').at).toEqual(at(41, 18));
    const [watcher] = moved.reaction!.watchers;
    expect(watcher!.at.x).toBeGreaterThanOrEqual(34);
    expect(watcher!.at.x).toBeLessThanOrEqual(38);
    expect(reasonFor(moved, { type: 'next' })).toBe('reaction');
    expect(play(moved, { type: 'pass' }).reaction).toBeUndefined();
    const shot = play(moved, { type: 'react', unit: '0-1', weapon: 0, profile: 'apcbc' });
    expect(last(shot, 'shot').modifiers).toContainEqual({ key: 'watch', value: -2 });
    expect(unit(shot, '0-1').watching).toBe(false);
    const hit = until((dice) => play({ ...moved, dice }, { type: 'react', unit: '0-1', weapon: 0, profile: 'apcbc' }), ({ units }) => units[1]!.status === 'destroyed');
    expect(unit(hit, '1-1').at).toEqual(watcher!.at);
  });
});

describe('special rules of weapons', () => {
  it('limit the ammunition', () => {
    const squad = 'german-wehrmacht-volksgrenadier-squad';
    const battle = scene('combat', [{ unitId: squad, side: 0, at: at(20) }, { unitId: TIGER, side: 1, at: at(30) }]);
    const shoot = { type: 'shoot', unit: '0-1', weapon: 1, profile: 'heat', target: '1-1' } as const;
    const shot = play(battle, shoot);
    const later = { ...shot, phase: 'combat' as const, units: shot.units.map((member) => ({ ...member, status: 'ready' as const, fired: [] })), result: undefined };
    expect(reasonFor(later, shoot)).toBe('ammunition');
  });

  it('give a second shot with sustained fire', () => {
    const shots = Array.from({ length: 200 }, (_, dice) => last(play(
      scene('combat', [{ unitId: PANZER, side: 0, at: at(10) }, { unitId: TIGER, side: 1, at: at(40) }], [], dice),
      { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1' },
    ), 'shot').rolls);
    expect(shots.every((rolls) => rolls.length === (rolls[0]![0]! >= 5 ? 2 : 1))).toBe(true);
  });

  it('jam a machine gun during its next turn', () => {
    const jammed = until((dice) => play(
      scene('combat', [{ unitId: GRENADIERS, side: 0, at: at(20) }, { unitId: RIFLES, side: 1, at: at(36) }], [], dice),
      { type: 'shoot', unit: '0-1', weapon: 1, profile: 'support-high', target: '1-1' },
    ), ({ log, result }) => !result && log.some(({ type }) => type === 'jam'));
    const shoot = { type: 'shoot', unit: '0-1', weapon: 1, profile: 'support', target: '1-1' } as const;
    const ready = (playerTurn: number) => ({ ...jammed, playerTurn, units: jammed.units.map((member) => ({ ...member, fired: [], pace: undefined })) });
    expect(reasonFor(ready(3), shoot)).toBe('jammed');
    expect(reasonFor(ready(5), shoot)).toBeUndefined();
  });
});

describe('end of the battle', () => {
  const pieces: Parameters<typeof scene>[1] = [{ unitId: TIGER, side: 0, at: at(10) }, { unitId: T34, side: 1, at: at(60) }];

  it('comes after the last turn, and with little difference it is a draw', () => {
    const battle = { ...scene('combat', pieces), playerTurn: 2 * rules.values.turns, active: 1 as const };
    expect(play(battle, { type: 'next' })).toMatchObject({ phase: 'finished', result: { destroyed: [0, 0] } });
    expect(play(battle, { type: 'next' }).result!.winner).toBeUndefined();
    const lost = { ...battle, units: battle.units.map((member) => (member.side === 1 ? { ...member, status: 'fled' as const } : member)) };
    expect(play(lost, { type: 'next' }).result!.winner).toBe(0);
    expect(play({ ...lost, forces: [{ name: '', cost: 500 }, { name: '', cost: 500 }] }, { type: 'next' }).result!.winner).toBeUndefined();
  });

  it('comes at the end of the turn in a battle that was started when they were longer', () => {
    const battle = { ...scene('movement', pieces), playerTurn: 13 };
    const combat = play(battle, { type: 'next' }, { type: 'next' });
    expect(combat.phase).toBe('combat');
    expect(play(combat, { type: 'next' })).toMatchObject({ phase: 'finished', playerTurn: 13 });
  });

  it('comes when a side concedes, and nothing else can be done', () => {
    const battle = play(scene('movement', pieces), { type: 'concede' });
    expect(battle.result).toMatchObject({ winner: 1, conceded: 0 });
    expect(reasonFor(battle, { type: 'next' })).toBe('phase');
  });
});

it('plays whole battles with random orders inside the limits', () => {
  const random = diceFrom(99);
  const pick = <T,>(items: readonly T[]): T => {
    let index = 0;
    for (let i = 0; i < 4; i += 1) index = index * 6 + random.roll() - 1;
    return items[index % items.length]!;
  };
  const orderFor = (battle: Battle): Order => {
    if (battle.reaction) {
      const { unit: id } = pick(battle.reaction.watchers);
      const weapons = rules.units.get(unit(battle, id).unitId)!.weapons!;
      const weapon = weapons.indexOf(pick(weapons));
      return pick<Order>([{ type: 'pass' }, { type: 'react', unit: id, weapon, profile: pick(rules.weapons.get(weapons[weapon]!.id)!.profiles).id }]);
    }
    const mine = battle.units.filter((member) => member.side === battle.active && member.status === 'ready');
    const own = pick(mine);
    const target = pick(battle.units.filter((member) => member.side !== battle.active && member.status === 'ready'));
    switch (battle.phase) {
      case 'movement':
        return { type: 'move', unit: own.id, pace: pick(PACES), path: [{ x: pick([10, 20, 30, 40, 50, 60]), y: pick([4, 14, 24, 34, 44]) }] };
      case 'actions':
        return { type: 'act', unit: own.id, action: pick(ACTIONS) };
      case 'combat': {
        const weapons = rules.units.get(own.unitId)!.weapons!;
        const weapon = weapons.indexOf(pick(weapons));
        return { type: 'shoot', unit: own.id, weapon, profile: pick(rules.weapons.get(weapons[weapon]!.id)!.profiles).id, target: target.id };
      }
      default:
        return { type: 'next' };
    }
  };

  const seen = new Set<string>();
  for (let game = 0; game < 200; game += 1) {
    const map = { ...presetMaps[game % presetMaps.length]!, name: 'x', savedAt: '' };
    const armies = [listOf(PANZER, [GRENADIERS, 2], PAK, STUG), listOf(T34, [RIFLES, 3], SHERMAN)] as [ReturnType<typeof listOf>, ReturnType<typeof listOf>];
    let battle = createBattle({ id: 'b', map, armies, dice: game, rulesetVersion: '1' }, catalogue);
    battle = play(battle, { type: 'next' }, { type: 'chooseZone', zone: pick([0, 1] as const) }, { type: 'placeAll' }, { type: 'next' });
    let orders = 0;
    while (battle.phase !== 'finished') {
      orders += 1;
      const order: Order = orders % 6 === 0 && !battle.reaction ? { type: 'next' } : orderFor(battle);
      const next = follows(battle, order, rules);
      // Asking the players for the dice, and rolling them at random, changes nothing.
      if (game < 40) expect(rollWith(battle, order, ({ random: values }) => values).battle).toEqual(next);
      if (!isRefusal(next)) battle = next;
      for (const member of battle.units) if (countersOf(member, rules).casualties > member.disorder) throw new Error(`${member.unitId} has more casualties than organisation lost`);
      if (orders > 5000) throw new Error('The battle does not end');
    }
    battle.log.forEach(({ type }) => seen.add(type));
    expect(battle.playerTurn).toBeLessThanOrEqual(2 * rules.values.turns);
    for (const member of battle.units) {
      expect(member.disorder).toBeGreaterThanOrEqual(0);
      expect(member.disorder).toBeLessThanOrEqual(6);
      expect(member.hitPoints).toBeGreaterThanOrEqual(0);
      // Counted with counters, one for each casualty of infantry and the rest for organisation, it is always the same.
      const { casualties, organisation } = countersOf(member, rules);
      expect(casualties + organisation).toBe(member.disorder);
      if (member.status === 'ready') expect(member.at!.x >= 0 && member.at!.x <= 72 && member.at!.y >= 0 && member.at!.y <= 48).toBe(true);
    }
  }
  for (const type of ['morale', 'recover', 'move', 'action', 'shot', 'armour', 'check', 'lost', 'end']) expect(seen, type).toContain(type);
}, 60000);

describe('averages of the approved rules', () => {
  /** Mean number of turns to destroy a target that does nothing. */
  function turnsToDestroy(shooter: string, target: string, distance: number, angle: number): number {
    const GAMES = 1500;
    let total = 0;
    for (let game = 0; game < GAMES; game += 1) {
      let battle = scene('combat', [{ unitId: shooter, side: 0, at: at(5) }, { unitId: target, side: 1, at: at(5 + distance), angle }], [], game * 7919);
      while (battle.phase !== 'finished' && total < GAMES * 30) {
        battle = play(battle, { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1' });
        battle = { ...battle, units: battle.units.map((member) => (member.side === 0 ? { ...member, fired: [] } : member)) };
        total += 1;
      }
    }
    return total / GAMES;
  }

  it.each([
    [PANZER, T34, 24, 4.9, 180],
    [T34, PANZER, 24, 14.4, 180],
    [TIGER, T34, 24, 3.1, 180],
    ['soviet-union-t-34-85', TIGER, 24, 5.4, 180],
    // From the side: the front of a Tiger I is almost out of reach.
    [T34, TIGER, 24, 17.3, 90],
    ['german-panther-g', 'soviet-union-t-34-85', 48, 3.9, 180],
  ])('%s destroys %s at %i inches in %f turns, turned %i degrees', (shooter, target, distance, expected, angle) => {
    expect(Math.abs(turnsToDestroy(shooter, target, distance, angle) / expected - 1)).toBeLessThan(0.1);
  });

  /** Hit points and organisation that an intact squad loses in one turn of fire at 24 inches. */
  it.each([
    ['an MG team', 'german-mg42-team', ['support-high', 'support'], RIFLES, [[0.76, 5.18], [0.02, 1.76], [0.01, 1.64]]],
    ['a grenadier squad', GRENADIERS, ['support', 'support-high', 'support'], RIFLES, [[1.15, 5.56], [0.04, 2.24], [0.01, 1.97]]],
    ['a rifle squad', RIFLES, ['support', 'support'], GRENADIERS, [[0.5, 4.24], [0.01, 1.27], [0, 0.94]]],
  ])('%s wears down infantry in the open and suppresses it in cover', (_, shooter, profiles, target, expected) => {
    const GAMES = 3000;
    for (const [index, kind] of ([undefined, 'woods', 'ruins'] as const).entries()) {
      const elements = kind ? [{ id: kind, kind, x: 34, y: 24, width: 4, height: 4, angle: 0 }] : [];
      const lost = [0, 0];
      for (let game = 0; game < GAMES; game += 1) {
        let battle = scene('combat', [{ unitId: shooter, side: 0, at: at(10) }, { unitId: target, side: 1, at: at(34) }], elements, game * 7919);
        for (const [weapon, profile] of profiles.entries()) {
          const order: Order = { type: 'shoot', unit: '0-1', weapon, profile, target: '1-1' };
          // A rifle cannot hit through the heaviest cover.
          if (battle.phase !== 'finished' && reasonFor(battle, order) !== 'outOfReach') battle = play(battle, order);
        }
        const squad = unit(battle, '1-1');
        lost[0]! += (6 - squad.hitPoints) / GAMES;
        lost[1]! += (squad.status === 'ready' ? squad.disorder : 6) / GAMES;
      }
      // Very small values change more with the dice.
      for (const [value, goal] of [[lost[0]!, expected[index]![0]!], [lost[1]!, expected[index]![1]!]] as const) {
        expect(Math.abs(value - goal), `${kind ?? 'open'}: ${value} instead of ${goal}`).toBeLessThan(Math.max(goal * 0.1, 0.03));
      }
    }
  }, 30000);
});

describe('recovering in command', () => {
  const HQ = 'german-kompanietrupp';
  /** The next command phase of side A, whose dice are all alike. */
  const recovering = (pieces: Piece[], value: number, morale = 6) =>
    rollWith({ ...scene('combat', [...pieces, { unitId: T34, side: 1, at: { x: 70, y: 46 } }]), active: 1 }, { type: 'next' }, ({ request: { kind, dice } }) => dice.map(() => (kind === 'morale' ? morale : value)));
  const squad = (extra: Partial<Piece> = {}): Piece => ({ unitId: GRENADIERS, side: 0, at: { x: 10, y: 10 }, disorder: 2, ...extra });
  const command = (extra: Partial<Piece> = {}): Piece => ({ unitId: HQ, side: 0, at: { x: 34, y: 10 }, command: 'company', ...extra });
  const first = ({ battle }: ReturnType<typeof recovering>, unitId = GRENADIERS as string) => battle.units.find((unit) => unit.unitId === unitId)!;
  const eventOf = (result: ReturnType<typeof recovering>, unitId?: string) => result.battle.log.find((event) => event.type === 'recover' && event.unit === first(result, unitId).id);

  it('adds 1 to each die up to the distance of the command, and says who helps', () => {
    const near = recovering([squad(), command()], 2);
    // One die for its two points.
    expect(first(near).disorder).toBe(1);
    expect(near.requests.at(-1)!.dice[0]).toMatchObject({ goal: 3, need: 2, parts: [{ key: 'command', value: 1 }] });
    expect(eventOf(near)).toMatchObject({ need: 2, recovered: 1, command: first(near, HQ).id });
    const far = recovering([squad(), command({ at: { x: 34.1, y: 10 } })], 2);
    expect(first(far).disorder).toBe(2);
    expect(eventOf(far)).not.toHaveProperty('command');
  });

  it.each([
    ['soviet-union-company-command', 'company', RIFLES, 12],
    ['united-states-company-headquarters', 'company', 'united-states-rifle-squad', 24],
    // A radio only helps the HQ of a company.
    ['united-states-company-headquarters', 'section', 'united-states-rifle-squad', 12],
    [TIGER, 'company', PANZER, 24],
    [T34, 'company', T34, 12],
  ] as const)('%s as HQ of a %s helps its kind up to its distance', (hq, post, unitId, range) => {
    const at = (x: number) => command({ unitId: hq, command: post, at: { x: 10 + x, y: 10 } });
    // What its die needs without help, less 1.
    const roll = rules.units.get(unitId)!.recover - 1;
    expect(first(recovering([squad({ unitId }), at(range)], roll), unitId).disorder).toBe(1);
    expect(first(recovering([squad({ unitId }), at(range + 0.1)], roll), unitId).disorder).toBe(2);
  });

  it('depends on the place in the company, not on the unit', () => {
    expect(first(recovering([squad(), command({ command: undefined })], 2)).disorder).toBe(2);
  });

  it('always fails with a 1, and does not add up', () => {
    expect(first(recovering([squad(), command()], 1)).disorder).toBe(2);
    const two = recovering([squad(), command(), command({ at: { x: 10, y: 20 } })], 1);
    expect(first(two).disorder).toBe(2);
    expect(two.requests.at(-1)!.dice[0]!.parts).toEqual([{ key: 'command', value: 1 }]);
  });

  it('never recovers casualties', () => {
    expect(first(recovering([squad({ hitPoints: 3, disorder: 5 }), command()], 6)).disorder).toBe(3);
  });

  it('of infantry helps guns, but neither vehicles, the enemy nor itself, and that of tanks does not help infantry', () => {
    expect(first(recovering([squad({ unitId: PAK }), command()], 2), PAK).disorder).toBe(1);
    expect(first(recovering([squad({ unitId: PANZER }), command()], 2), PANZER).disorder).toBe(2);
    expect(first(recovering([squad(), command({ unitId: TIGER })], 2)).disorder).toBe(2);
    expect(first(recovering([squad(), command({ side: 1 })], 2)).disorder).toBe(2);
    expect(first(recovering([command({ disorder: 2 })], 2), HQ).disorder).toBe(2);
  });

  it.each([
    ['disorganised', { disorder: 6 }, 6],
    ['destroyed', { status: 'destroyed' }, 6],
    ['fled', { status: 'fled' }, 6],
    ['shaken in this same phase', { alarmed: true }, 1],
  ] as Array<[string, Partial<Piece>, number]>)('is not given by a command that is %s', (_, state, morale) => {
    expect(first(recovering([squad(), command(state)], 2, morale)).disorder).toBe(2);
  });

  it('is not for the action Reorganise', () => {
    const start = scene('actions', [squad({ failedRecovery: 2 }), command(), { unitId: T34, side: 1, at: { x: 70, y: 46 } }]);
    const id = start.units.find(({ unitId }) => unitId === GRENADIERS)!.id;
    const { requests } = rollWith(start, { type: 'act', unit: id, action: 'reorganise' }, ({ request }) => request.dice.map(() => 2));
    expect(requests[0]!.dice[0]).toEqual({ unit: id, need: 3 });
  });
});
