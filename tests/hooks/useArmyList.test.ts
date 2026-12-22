/**
 * Saving, loading, importing and exporting armies in the browser.
 */
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ruleset, unitsById } from '../../src/data/catalogue';
import { armyBudget } from '../../src/domain/army/budget';
import { ARMIES_KEY, useArmyList } from '../../src/hooks/useArmyList';
import { downloadJson, downloadText } from '../../src/utils/files';

vi.mock('../../src/utils/files', () => ({ downloadJson: vi.fn(), downloadText: vi.fn() }));

const position = { x: 0, y: 0 };
function armyWithUnit(unitId: string, quantity: number) {
  return {
    id: 'army',
    name: 'Force',
    armyTypeId: 'ussr-stalingrad',
    savedAt: '2026-05-30T12:00:00.000Z',
    nodes: [
      { id: 'root', kind: 'army', label: 'Force', parentId: null, position },
      { id: 'unit', kind: 'unit', label: 'Unit', parentId: 'root', position, unitId, quantity },
    ],
  };
}
const store = (value: unknown) => localStorage.setItem(ARMIES_KEY, JSON.stringify(value));
const stored = () => JSON.parse(localStorage.getItem(ARMIES_KEY) ?? 'null');
const open = () => renderHook(() => useArmyList()).result;
const jsonFile = (value: unknown) => new File([JSON.stringify(value)], 'force.aow.json');
const settings = { name: 'New', pointBudget: 500 };

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});
afterEach(() => vi.restoreAllMocks());

describe('armies from release 0.1.1', () => {
  it('include renamed units in the budget and are stored with the current ids', () => {
    store({ _version: 2, armies: [armyWithUnit('soviet-is-2', 2)] });
    const unit = unitsById.get('soviet-union-is-2')!;
    const army = open().current.armies[0]!;
    const budget = armyBudget(army, unitsById, ruleset);

    expect(budget.spentPoints).toBe(unit.cost * 2);
    expect(unit.resourceCosts?.fuel).toBeGreaterThan(0);
    expect(budget.resources[0]).toMatchObject({ key: 'fuel', spent: unit.resourceCosts!.fuel! * 2, max: 139 });
    expect(army.rulesetVersion).toBeUndefined();
    expect(stored()).toMatchObject({ _version: 5, armies: [{ mode: 'free', nodes: [{}, {}, { unitId: 'soviet-union-is-2' }] }] });
  });

  it('resolve renamed units in imported files', async () => {
    const result = open();
    await act(() => result.current.importFile(jsonFile({ _version: 2, ...armyWithUnit('panzergrenadier-squad', 3) })));
    expect(result.current.armies[0]?.nodes[2]).toMatchObject({ unitId: 'german-panzergrenadier-squad', quantity: 3 });
  });
});

describe('ruleset version', () => {
  it('is recorded when a list is created or edited, not when it is opened or duplicated', () => {
    store({ _version: 4, armies: [{ ...armyWithUnit('soviet-union-is-2', 1), rulesetVersion: '0.0.1' }] });
    const result = open();
    expect(result.current.armies[0]?.rulesetVersion).toBe('0.0.1');
    act(() => void result.current.duplicateArmy(result.current.armies[0]!, 'Copy'));
    expect(result.current.armies[1]).toMatchObject({ name: 'Copy', rulesetVersion: '0.0.1' });
    act(() => result.current.addUnit('army', result.current.armies[0]!.nodes[1]!.id, 'soviet-union-is-2'));
    expect(result.current.armies[0]?.rulesetVersion).toBe(ruleset.version);
  });
});

describe('failed saves', () => {
  it('are reported, keep the change on screen and are cleared by the next good save', () => {
    const result = open();
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    act(() => void result.current.createArmy('german', settings, 'free'));
    expect(result.current.saveFailed).toBe(true);
    expect(result.current.armies).toHaveLength(1);

    setItem.mockRestore();
    act(() => void result.current.createArmy('german', settings, 'free'));
    expect(result.current.saveFailed).toBe(false);
    expect(stored().armies).toHaveLength(2);
  });
});

describe('backup', () => {
  it('adds its lists to the existing ones', async () => {
    const result = open();
    act(() => {
      for (const name of ['A', 'B', 'C']) result.current.createArmy('german', { ...settings, name }, 'companies');
    });
    act(() => result.current.exportAll());
    const backup = vi.mocked(downloadJson).mock.calls[0]![1];
    act(() => ['A', 'B'].forEach((name) => result.current.deleteArmy(result.current.armies.find((army) => army.name === name)!.id)));

    await act(() => result.current.importFile(jsonFile(backup)));
    expect(result.current.armies.map(({ name }) => name)).toEqual(['C', 'A', 'B', 'C']);
    expect(new Set(result.current.armies.map(({ id }) => id)).size).toBe(4);
  });

  it('rejects a file without readable lists and counts the unreadable ones of the rest', async () => {
    const result = open();
    await expect(result.current.importFile(jsonFile({ hello: 'world' }))).rejects.toThrow();
    await expect(result.current.importFile(new File(['not json'], 'x'))).rejects.toThrow();
    let outcome;
    await act(async () => {
      const armies = [armyWithUnit('soviet-is-2', 1), { id: 'broken' }];
      outcome = await result.current.importFile(jsonFile({ _version: 3, armies }));
    });
    expect(outcome).toMatchObject({ rejected: 1 });
    expect(result.current.armies).toHaveLength(1);
  });
});

describe('unreadable stored data', () => {
  it.each(['{"_version":99,"armies":[{"id":"future"}]}', 'broken {'])('%s is kept until discarded', (text) => {
    localStorage.setItem(ARMIES_KEY, text);
    const result = open();
    expect(result.current.isBlocked).toBe(true);
    act(() => void result.current.createArmy('german', settings, 'free'));
    expect(localStorage.getItem(ARMIES_KEY)).toBe(text);

    act(() => result.current.downloadUnreadable());
    expect(downloadText).toHaveBeenCalledWith(expect.any(String), text);
    act(() => result.current.discardUnreadable());
    expect(result.current.isBlocked).toBe(false);
    expect(stored()).toEqual({ _version: 5, armies: [] });
  });

  it('in one list does not affect the others and survives edits', () => {
    store({ _version: 3, armies: [armyWithUnit('soviet-union-is-2', 1), { id: 'broken' }] });
    const result = open();
    expect(result.current.unreadableCount).toBe(1);
    act(() => result.current.addUnit('army', result.current.armies[0]!.nodes[1]!.id, 'soviet-union-is-2'));
    expect(stored().unreadable).toEqual([{ id: 'broken' }]);
    act(() => result.current.discardUnreadable());
    expect(stored().unreadable).toBeUndefined();
    expect(result.current.armies).toHaveLength(1);
  });
});
