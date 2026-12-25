import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Battle } from '../../src/domain/battle/types';
import { BATTLES_KEY, useBattles } from '../../src/hooks/useBattles';
import { downloadJson, downloadText } from '../../src/utils/files';
import { GRENADIERS, play, RIFLES, scene, T34, TIGER, until } from '../domain/battle/helpers';

vi.mock('../../src/utils/files', () => ({ downloadJson: vi.fn(), downloadText: vi.fn() }));

const battle = scene('combat', [
  { unitId: TIGER, side: 0, at: { x: 10, y: 10 } }, { unitId: GRENADIERS, side: 0, at: { x: 10, y: 20 } },
  { unitId: T34, side: 1, at: { x: 40, y: 10 } }, { unitId: RIFLES, side: 1, at: { x: 40, y: 20 } },
]);
const open = () => renderHook(() => useBattles()).result;
const stored = () => JSON.parse(localStorage.getItem(BATTLES_KEY) ?? 'null');
const keep = (...battles: unknown[]) => localStorage.setItem(BATTLES_KEY, JSON.stringify({ _version: 1, battles }));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});
afterEach(() => vi.restoreAllMocks());

it('saves a battle whole, so that it goes on with the same rolls', () => {
  const shoot = { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1' } as const;
  const result = open();
  act(() => result.current.addBattle(battle));
  act(() => result.current.saveBattle(play(battle, shoot)));
  const [read] = open().current.battles as [Battle];
  expect({ ...read, savedAt: '' }).toEqual({ ...JSON.parse(JSON.stringify(play(battle, shoot))), savedAt: '' });
  const again = { ...shoot, unit: '0-2', weapon: 1, profile: 'support', target: '1-2' };
  expect(play(read, again).log).toEqual(play(play(battle, shoot), again).log);
  act(() => result.current.deleteBattle(battle.id));
  expect(stored()).toEqual({ _version: 11, battles: [] });
});

it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])('reads the battles of version %i as they are', (_version) => {
  const check = { type: 'check', target: '1-2', rolls: [1, 4], suppression: -2, need: 3, disorder: 2, casualties: 1 };
  const old = JSON.parse(JSON.stringify({ ...battle, log: [check] }));
  localStorage.setItem(BATTLES_KEY, JSON.stringify({ _version, battles: [old] }));
  const result = open();
  expect(result.current).toMatchObject({ unreadableCount: 0, isBlocked: false });
  expect(result.current.battles).toEqual([old]);
  const saved = { ...old, log: [{ ...check, saves: { rolls: [3], need: 3 } }] };
  act(() => result.current.saveBattle(saved));
  expect(stored()).toMatchObject({ _version: 11, battles: [{ log: saved.log }] });
  expect(open().current.battles[0]!.log).toEqual(saved.log);
});

it('gives the HQ ability to the units of command of battles saved before version 11', () => {
  const units = [{ ...battle.units[0]!, unitId: 'german-kompanietrupp' }, ...battle.units.slice(1)];
  const commandsOf = (_version: number) => {
    localStorage.setItem(BATTLES_KEY, JSON.stringify({ _version, battles: [{ ...battle, units }] }));
    return open().current.battles[0]!.units.flatMap(({ id, command }) => (command ? [[id, command]] : []));
  };
  expect(commandsOf(10)).toEqual([[units[0]!.id, 'company']]);
  expect(commandsOf(11)).toEqual([]);
});

it('keeps the hits on armour as they were before the die of penetration, and those with it', () => {
  const hit = { type: 'armour', target: '1-1', facing: 'front', penetration: 11, angle: 0, margin: 2, armour: 9 };
  const log = [
    { ...hit, damage: { roll: 6, total: 12, lost: 7 } },
    { ...hit, die: { roll: 6, modifier: -3 }, damage: { roll: 6, total: 15, lost: 7, destroys: true } },
  ];
  localStorage.setItem(BATTLES_KEY, JSON.stringify({ _version: 3, battles: [{ ...battle, log }] }));
  const result = open();
  expect(result.current).toMatchObject({ unreadableCount: 0, isBlocked: false });
  expect(result.current.battles[0]!.log).toEqual(log);
});

it('goes on with a battle of version 8, with the critical hits that destroyed as they were', () => {
  const hit = { type: 'armour', target: '1-1', facing: 'front', penetration: 11, angle: 0, margin: 2, armour: 9, die: { roll: 6, modifier: -3 } };
  const log = [{ ...hit, damage: { roll: 1, total: 6, lost: 2 } }, { ...hit, damage: { roll: 6, total: 15, lost: 7, destroys: true } }];
  localStorage.setItem(BATTLES_KEY, JSON.stringify({ _version: 8, battles: [{ ...battle, log }] }));
  const result = open();
  const [read] = result.current.battles as [Battle];
  expect(read.log).toEqual(log);
  const next = until((dice) => play({ ...read, dice }, { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1' }), (played) => played.log.some((event) => event.type === 'armour' && event.damage?.disorder === 2));
  act(() => result.current.saveBattle(next));
  expect(stored()._version).toBe(11);
  expect(open().current.battles[0]!.log).toEqual(next.log);
  expect(next.log.slice(0, 2)).toEqual(log);
});

it('goes on with a turn of version 9 in which a vehicle had fired, and keeps what it fires', () => {
  const units = battle.units.map((unit) => (unit.id === '0-1' ? { ...unit, fired: [1] } : unit));
  localStorage.setItem(BATTLES_KEY, JSON.stringify({ _version: 9, battles: [{ ...battle, units }] }));
  const result = open();
  const [read] = result.current.battles as [Battle];
  const next = play(read, { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1' });
  expect(next.units[0]).toMatchObject({ fired: [1, 0], fire: 'main', turret: { end: 'front' } });
  act(() => result.current.saveBattle(next));
  expect(open().current.battles[0]!.units[0]).toMatchObject({ fire: 'main', turret: next.units[0]!.turret });
});

it('keeps who helped to recover', () => {
  const recover = { type: 'recover', unit: '0-1', rolls: [2, 5], need: 2, recovered: 2 };
  const log = [recover, { ...recover, command: '0-2' }];
  localStorage.setItem(BATTLES_KEY, JSON.stringify({ _version: 6, battles: [{ ...battle, log }] }));
  expect(open().current.battles[0]!.log).toEqual(log);
});

it('keeps apart the battles that are damaged or have units that no longer exist', () => {
  const gone = { ...battle, id: 'gone', units: [{ ...battle.units[0], unitId: 'german-gone' }] };
  keep({ id: 'x' }, battle, gone);
  const result = open();
  expect(result.current).toMatchObject({ unreadableCount: 2, isBlocked: false, battles: [{ id: battle.id }] });
  act(() => result.current.deleteBattle(battle.id));
  expect(stored().unreadable).toHaveLength(2);
  result.current.downloadUnreadable();
  expect(downloadJson).toHaveBeenCalledWith(expect.any(String), [{ id: 'x' }, JSON.parse(JSON.stringify(gone))]);
  act(() => result.current.discardUnreadable());
  expect(stored()).toEqual({ _version: 11, battles: [] });
});

it('never writes over data of an unknown version', () => {
  const text = JSON.stringify({ _version: 12, battles: [] });
  localStorage.setItem(BATTLES_KEY, text);
  const result = open();
  act(() => result.current.addBattle(battle));
  expect(result.current).toMatchObject({ isBlocked: true, battles: [] });
  expect(localStorage.getItem(BATTLES_KEY)).toBe(text);
  result.current.downloadUnreadable();
  expect(downloadText).toHaveBeenCalledWith(expect.any(String), text);
  act(() => result.current.discardUnreadable());
  expect(result.current.isBlocked).toBe(false);
});

it('reports a save that failed and goes on with the battle', () => {
  const result = open();
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full');
  });
  act(() => result.current.addBattle(battle));
  expect(result.current).toMatchObject({ saveFailed: true, battles: [{ id: battle.id }] });
  setItem.mockRestore();
  act(() => result.current.saveBattle(battle));
  expect(result.current.saveFailed).toBe(false);
});

it('keeps the cover that the players chose for a shot', () => {
  const cover = { ...battle, units: battle.units.map((unit) => ({ ...unit })) };
  const result = open();
  act(() => result.current.addBattle(cover));
  const shot = play(cover, { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1', cover: 'fortified' });
  act(() => result.current.saveBattle(shot));
  expect(open().current.battles[0]!.log.find(({ type }) => type === 'shot')).toMatchObject({ cover: 'fortified' });
});

it('keeps who plays each side, and gives both to people in the battles from before', () => {
  const [a, b] = battle.forces;
  const against = { ...battle, id: 'against', forces: [a, { ...b, computer: { level: 'easy', isAway: true } }] as Battle['forces'] };
  const result = open();
  act(() => result.current.addBattle(against));
  expect(open().current.battles[0]!.forces).toEqual(JSON.parse(JSON.stringify(against.forces)));

  localStorage.setItem(BATTLES_KEY, JSON.stringify({ _version: 6, battles: [battle] }));
  expect(open().current.battles[0]!.forces.some(({ computer }) => computer)).toBe(false);
});

it('keeps the objectives, the points and the turns', () => {
  const start: Battle = {
    ...battle, phase: 'combat', turns: 4, objectives: [{ id: '1', x: battle.units[0]!.at!.x, y: battle.units[0]!.at!.y }, { id: '2', x: 1, y: 1 }], held: [1, null],
  };
  const scored = play(start, { type: 'next' });
  expect(scored.log.some(({ type }) => type === 'score')).toBe(true);
  const result = open();
  act(() => result.current.addBattle(scored));
  expect(open().current.battles[0]).toEqual({ ...JSON.parse(JSON.stringify(scored)), savedAt: expect.any(String) });
  const ended = play(scored, { type: 'concede' });
  act(() => result.current.saveBattle(ended));
  expect(open().current.battles[0]!.result!.points).toEqual(ended.result!.points);
});
