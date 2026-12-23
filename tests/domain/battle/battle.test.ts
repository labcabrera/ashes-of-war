import { describe, expect, it } from 'vitest';
import { presetMaps } from '../../../src/data/maps';
import { chanceOf, diceFrom, sum } from '../../../src/domain/battle/dice';
import { groundAt, type Placed } from '../../../src/domain/battle/field';
import { isMachineGun, planShot, shotsOf, type Shot } from '../../../src/domain/battle/fire';
import { createBattle } from '../../../src/domain/battle/force';
import { follows } from '../../../src/domain/battle/orders';
import { battleValuesSchema } from '../../../src/domain/battle/schema';
import { ACTIONS, isRefusal, type Battle, type BattleEvent, type BattleUnit, type Order } from '../../../src/domain/battle/types';
import battleJson from '../../../src/data/battle.json';
import { PACES } from '../../../src/domain/types';
import type { MapElement } from '../../../src/domain/map/types';
import { GRENADIERS, listOf, PAK, PANZER, play, reasonFor, RIFLES, rules, scene, SHERMAN, STUG, T34, TIGER, unit, until, rollWith } from './helpers';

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
      while (roll[roll.length - 1] === 6) roll.push(dice.roll());
      return roll;
    });
    for (const need of [-1, 2, 5, 6, 7, 9, 13]) {
      const share = rolls.filter((roll) => roll[0] !== 1 && sum(roll) >= need).length / rolls.length;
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
    expect((shotOf(duel()) as Shot)).toMatchObject({ need: 3, shots: 1, chance: 4 / 6 });
    expect(modifiers(duel({}, { at: at(71) }))).toEqual({ ballistic: 2, distance: -2 });
    expect(modifiers(duel({ pace: 'tactical', disorder: 3 }))).toEqual({ ballistic: 2, pace: -2, disorder: -2 });
    expect(modifiers(duel({ pace: 'cruise' }))).toMatchObject({ pace: -4 });
    expect(modifiers(duel({ aimTurn: 1 }))).toEqual({ ballistic: 2, aim: 2 });
    expect(modifiers(duel({ aimTurn: 1 }, { pace: 'tactical' }))).toEqual({ ballistic: 2 });
    expect(modifiers(duel({}, {}, [hill]))).toEqual({ ballistic: 2, raised: 1 });
    expect(modifiers(duel({}, { unitId: RIFLES, pace: 'dash' }))).toEqual({ ballistic: 2, exposed: 3 });
    expect(modifiers(duel({}, {}, [{ ...hill, kind: 'ruins', x: 40 }]))).toEqual({ ballistic: 2, cover: -4 });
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

  it('of a Tiger I stops a T-34/76 from the front, whatever it rolls, but not from the side', () => {
    const impacts = Array.from({ length: 3000 }, (_, dice) => last(shot(at(12), TIGER)(dice), 'armour')).filter(Boolean);
    expect(impacts.length).toBeGreaterThan(1000);
    expect(impacts.every(({ facing, margin, damage }) => facing === 'front' && margin <= 3 && !damage)).toBe(true);
    const battle = until(shot(at(36, 0), TIGER), ({ log }) => log.some((event) => event.type === 'armour' && event.margin === 2));
    expect(last(battle, 'armour')).toMatchObject({ facing: 'side', penetration: 7, armour: 8, angle: 0, damage: { total: expect.any(Number) as number } });
  });

  it('costs one point of organisation when it stops the shot and the check fails', () => {
    const battle = until(shot(at(12), TIGER), ({ log }) => log.some((event) => event.type === 'armour' && event.check!.roll < 3));
    expect(unit(battle, '1-1')).toMatchObject({ disorder: 1, hitPoints: 11 });
  });

  it.each([
    ['superficial', 1, 6, (lost: number) => lost === 1],
    ['normal', 7, 10, (lost: number) => lost >= 1 && lost <= 6],
    ['critical', 11, 99, (lost: number) => lost >= 7 && lost <= 12],
  ])('gives %s damage', (_, from, to, isRight) => {
    const battles = Array.from({ length: 400 }, (__, dice) => shot(at(12), T34, PANZER)(dice));
    const damages = battles.map((battle) => last(battle, 'armour')?.damage).filter((damage) => damage && damage.total >= from && damage.total <= to);
    expect(damages.length).toBeGreaterThan(0);
    expect(damages.every((damage) => isRight(damage!.lost))).toBe(true);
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

  it('lose organisation, and hit points only with a 1', () => {
    expect(unit(until(rifles, checked([2])), '1-1')).toMatchObject({ disorder: 1, hitPoints: 6 });
    expect(unit(until(rifles, checked([1])), '1-1')).toMatchObject({ disorder: 1, hitPoints: 5, bloodied: true });
    expect(unit(until(rifles, checked([3])), '1-1')).toMatchObject({ disorder: 0, hitPoints: 6 });
    const broken = fire(RIFLES, 2, 'support', GRENADIERS, { disorder: 6 });
    expect(unit(until(broken, checked([2])), '1-1')).toMatchObject({ disorder: 6, hitPoints: 5 });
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
    const crew = until(fire(PAK, 2, 'support', GRENADIERS, { casualties: 2 }), ({ log }) => log.some(({ type }) => type === 'lost'));
    expect(unit(crew, '1-1')).toMatchObject({ status: 'destroyed', casualties: 3, hitPoints: 8 });
    const shell = until(fire(PAK, MAIN, 'apcbc', PANZER), ({ log }) => log.some(({ type }) => type === 'armour'));
    expect(unit(shell, '1-1').hitPoints).toBeLessThan(8);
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
    const battle = { ...scene('combat', pieces), playerTurn: 16, active: 1 as const };
    expect(play(battle, { type: 'next' })).toMatchObject({ phase: 'finished', result: { destroyed: [0, 0] } });
    expect(play(battle, { type: 'next' }).result!.winner).toBeUndefined();
    const lost = { ...battle, units: battle.units.map((member) => (member.side === 1 ? { ...member, status: 'fled' as const } : member)) };
    expect(play(lost, { type: 'next' }).result!.winner).toBe(0);
    expect(play({ ...lost, forces: [{ name: '', cost: 500 }, { name: '', cost: 500 }] }, { type: 'next' }).result!.winner).toBeUndefined();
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
    let battle = createBattle({ id: 'b', map, armies, dice: game, rulesetVersion: '1' }, rules.units);
    battle = play(battle, { type: 'next' }, { type: 'chooseZone', zone: pick([0, 1] as const) }, { type: 'placeAll' }, { type: 'next' });
    let orders = 0;
    while (battle.phase !== 'finished') {
      orders += 1;
      const order: Order = orders % 6 === 0 && !battle.reaction ? { type: 'next' } : orderFor(battle);
      const next = follows(battle, order, rules);
      // Asking the players for the dice, and rolling them at random, changes nothing.
      if (game < 40) expect(rollWith(battle, order, ({ random: values }) => values).battle).toEqual(next);
      if (!isRefusal(next)) battle = next;
      if (orders > 5000) throw new Error('The battle does not end');
    }
    battle.log.forEach(({ type }) => seen.add(type));
    expect(battle.playerTurn).toBeLessThanOrEqual(16);
    for (const member of battle.units) {
      expect(member.disorder).toBeGreaterThanOrEqual(0);
      expect(member.disorder).toBeLessThanOrEqual(6);
      expect(member.hitPoints).toBeGreaterThanOrEqual(0);
      if (member.status === 'ready') expect(member.at!.x >= 0 && member.at!.x <= 72 && member.at!.y >= 0 && member.at!.y <= 48).toBe(true);
    }
  }
  for (const type of ['morale', 'recover', 'move', 'action', 'shot', 'armour', 'check', 'lost', 'end']) expect(seen, type).toContain(type);
}, 60000);

describe('averages of the approved rules', () => {
  /** Mean number of turns to destroy a target that does nothing. */
  function turnsToDestroy(shooter: string, target: string, distance: number): number {
    const GAMES = 1500;
    let total = 0;
    for (let game = 0; game < GAMES; game += 1) {
      let battle = scene('combat', [{ unitId: shooter, side: 0, at: at(5) }, { unitId: target, side: 1, at: at(5 + distance), angle: 180 }], [], game * 7919);
      while (battle.phase !== 'finished' && total < GAMES * 30) {
        battle = play(battle, { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1' });
        battle = { ...battle, units: battle.units.map((member) => (member.side === 0 ? { ...member, fired: [] } : member)) };
        total += 1;
      }
    }
    return total / GAMES;
  }

  it.each([
    [PANZER, T34, 24, 2.8],
    [T34, PANZER, 24, 8.9],
    [TIGER, T34, 24, 1.7],
    ['soviet-union-t-34-85', TIGER, 24, 2.5],
    ['german-panther-g', 'soviet-union-t-34-85', 48, 3.7],
  ])('%s destroys %s at %i inches in %f turns', (shooter, target, distance, expected) => {
    expect(Math.abs(turnsToDestroy(shooter, target, distance) / expected - 1)).toBeLessThan(0.1);
  });

  it.each([['open ground', [], 1.3], ['light cover', ['woods'], 3.3], ['heavy cover', ['ruins'], 4.3]] as const)('a squad in %s keeps its hit points', (_, cover, expected) => {
    const GAMES = 1200;
    let total = 0;
    const elements = cover.map((kind): MapElement => ({ id: kind, kind, x: 34, y: 24, width: 8, height: 8, angle: 0 }));
    for (let game = 0; game < GAMES; game += 1) {
      let battle = scene('combat', [{ unitId: GRENADIERS, side: 0, at: at(10) }, { unitId: RIFLES, side: 1, at: at(34) }], elements, game * 7919);
      for (let turn = 0; turn < 8 && battle.phase !== 'finished'; turn += 1) {
        for (const weapon of [0, 1, 2]) {
          if (battle.phase === 'finished') break;
          const next = follows(battle, { type: 'shoot', unit: '0-1', weapon, profile: 'support', target: '1-1' }, rules);
          if (!isRefusal(next)) battle = next;
        }
        if (battle.phase === 'finished' || turn === 7) break;
        // Without morale, as in the calculation: only the organisation is recovered.
        battle = play({ ...battle, units: battle.units.map((member) => ({ ...member, bloodied: false, alarmed: false })) }, { type: 'next' });
        if (battle.phase === 'finished') break;
        battle = { ...battle, phase: 'combat', active: 0, units: battle.units.map((member) => ({ ...member, fired: [], shaken: false, jammed: {} })) };
      }
      const squad = unit(battle, '1-1');
      total += squad.status === 'fled' ? 1 : squad.hitPoints;
    }
    expect(Math.abs(total / GAMES / expected - 1)).toBeLessThan(0.1);
  });
});
