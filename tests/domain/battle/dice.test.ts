import { describe, expect, it } from 'vitest';
import { diceFrom, outcomeOf, rollAgain, RollNeeded, ROLL_KINDS, ROLL_PARTS, sum, worthOf } from '../../../src/domain/battle/dice';
import { EXTRAS, type Battle, type Extra, type Order } from '../../../src/domain/battle/types';
import en from '../../../src/i18n/en/translation.json';
import es from '../../../src/i18n/es/translation.json';
import { followsWith } from '../../../src/domain/battle/orders';
import { GRENADIERS, RIFLES, rollWith, rules, scene, T34, TIGER, unit } from './helpers';

const gun: Order = { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1' };
const duel = (extra = {}) => scene('combat', [
  { unitId: TIGER, side: 0, at: { x: 10, y: 24 } },
  { unitId: T34, side: 1, at: { x: 34, y: 24 }, ...extra },
]);
const queue = (...groups: number[][]) => () => groups.shift()!;

describe('dice given by the players', () => {
  it('are asked for group by group, with what each one needs', () => {
    const { battle, requests } = rollWith(duel({ angle: 180 }), gun, queue([6], [6], [1], [1], [4]));
    expect(requests.map(({ kind }) => kind)).toEqual(['shot', 'again', 'penetration', 'damage', 'lost']);
    expect(requests[1]!.dice[0]!.need).toBe(requests[0]!.dice[0]!.need! - 6);
    expect(battle.log.find(({ type }) => type === 'shot')).toMatchObject({ rolls: [[6, 6]], hits: 1 });
    expect(battle.log.find(({ type }) => type === 'armour')).toMatchObject({ die: { roll: 1 }, damage: { roll: 1 } });
  });

  it('decide the result', () => {
    expect(unit(rollWith(duel(), gun, queue([1])).battle, '1-1').hitPoints).toBe(7);
    expect(rollWith(duel(), gun, queue([1])).requests).toHaveLength(1);
  });

  it('cannot be rolled twice: the state of the dice changes too', () => {
    const start = duel();
    expect(rollWith(start, gun, queue([1])).battle.dice).not.toBe(start.dice);
  });

  it('are asked for the whole side in the command phase', () => {
    const start = scene('combat', [
      { unitId: TIGER, side: 0, at: { x: 10, y: 24 } },
      { unitId: RIFLES, side: 1, at: { x: 40, y: 10 }, disorder: 6 },
      { unitId: T34, side: 1, at: { x: 60, y: 40 }, disorder: 2 },
    ]);
    const { requests, battle } = rollWith(start, { type: 'next' }, ({ request }) => request.dice.map(() => 6));
    expect(requests.map(({ kind, dice }) => [kind, dice.length])).toEqual([['morale', 1], ['recover', 4]]);
    expect(battle.units.filter(({ side }) => side === 1).map(({ disorder }) => disorder)).toEqual([3, 1]);
  });

  it('are not asked for when nothing is rolled', () => {
    const start: Battle = scene('movement', [{ unitId: GRENADIERS, side: 0, at: { x: 10, y: 24 } }, { unitId: T34, side: 1, at: { x: 60, y: 24 } }]);
    expect(rollWith(start, { type: 'next' }, () => []).requests).toEqual([]);
  });

  it('explain what is added to them, which always gives what they need', () => {
    const total = (parts: Array<{ value: number }> = []) => sum(parts.map(({ value }) => value));
    const { requests } = rollWith(duel({ angle: 180 }), gun, queue([6], [6], [1], [1], [4]));
    for (const { kind, dice } of requests) {
      for (const { goal, need, parts, bonus, impact } of dice) {
        if (goal !== undefined) expect(goal - total(parts), kind).toBe(need);
        if (bonus !== undefined) expect(total(parts), kind).toBe(bonus);
        if (impact) expect(parts).toContainEqual({ key: 'excess', value: total(impact) });
      }
    }
    expect(requests[1]!.dice[0]!.parts).toContainEqual({ key: 'rolled', value: 6 });
    // The second die is the last one, even with a 6.
    expect(requests[1]!.dice[0]!.isOpen).toBeUndefined();

    // The front of a Tiger stops a machine gun of a T-34 or its gun from far away: the impact says by how much.
    const far = scene('combat', [{ unitId: T34, side: 0, at: { x: 2, y: 24 } }, { unitId: TIGER, side: 1, at: { x: 70, y: 24 } }]);
    const profile = rules.weapons.get(rules.units.get(T34)!.weapons![0]!.id)!.profiles[0]!.id;
    const stopped = rollWith(far, { type: 'shoot', unit: '0-1', weapon: 0, profile, target: '1-1' }, ({ request }) => request.dice.map(({ need = 5 }) => Math.min(6, Math.max(2, need))));
    const check = stopped.requests.find(({ kind }) => kind === 'resilience');
    expect(total(check?.dice[0]?.impact)).toBeLessThanOrEqual(0);
  });

  it('can be rolled again, always with the same results and without those of the next group', () => {
    const roll = followsWith(duel(), gun, rules, []) as RollNeeded;
    expect(roll).toBeInstanceOf(RollNeeded);
    expect(rollAgain(roll, 1, 20)).toEqual(rollAgain(roll, 1, 20));
    expect(rollAgain(roll, 2, 20)).not.toEqual(rollAgain(roll, 1, 20));
    const next = diceFrom(roll.state);
    expect(rollAgain(roll, 1, 20)).not.toEqual(Array.from({ length: 20 }, () => next.roll()));
    expect(rollAgain(roll, 1, 200).every((value) => value >= 1 && value <= 6)).toBe(true);
  });

  it('take the modifiers that the players add, once and only if the shot does not have them', () => {
    const first = (extras: Extra[], battle = duel()) => (followsWith(battle, { ...gun, extras } as Order, rules, []) as RollNeeded).request.dice[0]!;
    const { need } = first([]);
    expect(first(['aim']).need).toBe(need! - rules.values.aim);
    expect(first(['aim', 'aim']).need).toBe(need! - rules.values.aim);
    expect(first(['lightSmoke', 'heavySmoke']).parts!.filter(({ key }) => key === 'smoke')).toHaveLength(1);
    // Only infantry can be exposed, and who has already aimed does not aim twice.
    expect(first(['exposed']).need).toBe(need);
    const aimed = duel();
    aimed.units[0]!.aimTurn = aimed.playerTurn;
    expect(first(['aim'], aimed)).toEqual(first([], aimed));
    const { battle } = rollWith(duel(), { ...gun, extras: ['heavySmoke'] } as Order, queue([1]));
    expect(battle.log.find(({ type }) => type === 'shot')).toMatchObject({ modifiers: expect.arrayContaining([{ key: 'smoke', value: -4, isAdded: true }]) });
  });

  it('must be results of a D6', () => {
    expect(() => followsWith(duel(), gun, rules, [[7]])).toThrow();
    expect(() => followsWith(duel(), gun, rules, [[2, 3]])).toThrow();
  });
});

it('a D3 is half of the die, rounding up', () => {
  expect([1, 2, 3, 4, 5, 6].map((value) => worthOf({ isD3: true }, value))).toEqual([1, 1, 2, 2, 3, 3]);
  expect(worthOf({ bonus: 3 }, 4)).toBe(7);
  expect(worthOf({ bonus: 1, isD3: true }, 5)).toBe(4);
});

it('a result passes, fails or is rolled again', () => {
  expect(outcomeOf({ need: 1, failsOnOne: true, isOpen: true }, 1)).toBe('fail');
  expect(outcomeOf({ need: 1, isOpen: true }, 1)).toBe('pass');
  expect(outcomeOf({ need: 3, isOpen: true }, 6)).toBe('again');
  expect(outcomeOf({ need: 3 }, 6)).toBe('pass');
  expect(outcomeOf({ need: 3 }, 2)).toBe('fail');
  expect(outcomeOf({ bonus: 3 }, 2)).toBeUndefined();
});

it.each([['en', en], ['es', es]])('every roll has its texts in %s', (_, { battle: { roll } }) => {
  expect(Object.keys(roll.title).sort()).toEqual([...ROLL_KINDS].sort());
  expect(Object.keys(roll.partHelp).sort()).toEqual([...ROLL_PARTS].sort());
  expect(Object.keys(roll.extra).sort()).toEqual([...EXTRAS].sort());
  expect(Object.keys(roll.part).sort()).toEqual([...ROLL_PARTS].sort());
  expect(Object.keys(roll.help).sort()).toEqual([...ROLL_KINDS].sort());
});
