/**
 * Verifies that armies saved or exported by release 0.1.1 keep their units and budget.
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import armyTypesData from '../../src/data/army-types/army-types.json';
import { allUnits } from '../../src/data/catalogue';
import { useArmyList } from '../../src/hooks/useArmyList';
import type { Army, ArmyType } from '../../src/types/army';

const ARMIES_KEY = 'aow:armies';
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

describe('useArmyList with armies from release 0.1.1', () => {
  beforeEach(() => localStorage.clear());

  it('includes renamed units in the budget and rewrites the stored ids', async () => {
    localStorage.setItem(ARMIES_KEY, JSON.stringify({ _version: 2, armies: [armyWithUnit('soviet-is-2', 2)] }));
    const armyType = armyTypesData.armyTypes.find(({ id }) => id === 'ussr-stalingrad') as ArmyType;
    const unit = allUnits.find(({ id }) => id === 'soviet-union-is-2');
    if (!unit) throw new Error('IS-2 is missing from the catalogue');
    expect(Object.keys(unit.resourceCosts ?? {})).not.toEqual([]);

    const { result } = renderHook(() => useArmyList());
    const budget = result.current.computeBudget(result.current.armies[0] as Army, armyType);

    expect(budget.spentPoints).toBe(unit.cost * 2);
    expect(budget.pools.map(({ key, spent }) => [key, spent])).toEqual(
      armyType.resourcePools.map(({ key }) => [key, (unit.resourceCosts?.[key] ?? 0) * 2]),
    );
    await waitFor(() => expect(localStorage.getItem(ARMIES_KEY)).toContain('"soviet-union-is-2"'));
    expect(localStorage.getItem(ARMIES_KEY)).not.toContain('"soviet-is-2"');
  });

  it('resolves renamed units in imported files', async () => {
    const payload = { _version: 2, ...armyWithUnit('panzergrenadier-squad', 3) };
    const file = new File([JSON.stringify(payload)], 'force.aow.json', { type: 'application/json' });
    const onSuccess = vi.fn();
    const onError = vi.fn();

    const { result } = renderHook(() => useArmyList());
    act(() => result.current.importArmy(file, onSuccess, onError));

    await waitFor(() => expect(result.current.armies).toHaveLength(1));
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(onError).not.toHaveBeenCalled();
    expect(result.current.armies[0]?.nodes.find((node) => node.kind === 'unit')).toMatchObject({
      unitId: 'german-panzergrenadier-squad',
      quantity: 3,
    });
  });
});
