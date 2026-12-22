/**
 * Verifies conversion and validation of persisted hierarchical army-list schemas.
 */
import { describe, expect, it } from 'vitest';
import { migrateArmiesStore, readArmyFile } from '../../../src/domain/army/store';

describe('army storage migrations', () => {
  it('migrates a flat v1 army into a rooted company hierarchy without changing quantities', () => {
    const migrated = migrateArmiesStore({
      _version: 1,
      armies: [{
        id: 'legacy-army',
        name: 'Legacy force',
        armyTypeId: 'de-early-war',
        units: [
          { unitId: 'unit-a', quantity: 2 },
          { unitId: 'unit-b', quantity: 1 },
        ],
        savedAt: '2026-05-25T12:00:00.000Z',
      }],
    });

    expect(migrated?._version).toBe(4);
    expect(migrated?.armies[0]?.faction).toBe('german');
    expect(migrated?.armies[0]?.pointBudget).toBe(1000);
    expect(migrated?.armies[0]?.nodes.map((node) => node.kind)).toEqual(['army', 'company', 'unit', 'unit']);
    expect(
      migrated?.armies[0]?.nodes.filter((node) => node.kind === 'unit').map((node) => node.quantity),
    ).toEqual([2, 1]);
  });

  it('rejects v2 armies containing cyclic parent relations', () => {
    const migrated = migrateArmiesStore({
      _version: 2,
      armies: [{
        id: 'invalid',
        name: 'Cycle',
        armyTypeId: 'de-early-war',
        savedAt: '2026-05-25T12:00:00.000Z',
        nodes: [
          { id: 'root', kind: 'army', label: 'Cycle', parentId: null, position: { x: 0, y: 0 } },
          { id: 'a', kind: 'company', label: 'A', parentId: 'b', position: { x: 0, y: 0 } },
          { id: 'b', kind: 'platoon', label: 'B', parentId: 'a', position: { x: 0, y: 0 } },
        ],
      }],
    });

    expect(migrated?.armies).toEqual([]);
    expect(migrated?.unreadable).toMatchObject([{ id: 'invalid' }]);
  });

  it('resolves renamed unit ids in v1 armies', () => {
    const migrated = migrateArmiesStore({
      _version: 1,
      armies: [{
        id: 'legacy-army',
        name: 'Legacy force',
        armyTypeId: 'ussr-stalingrad',
        units: [{ unitId: 'soviet-is-2', quantity: 2 }],
        savedAt: '2026-05-25T12:00:00.000Z',
      }],
    });

    expect(migrated?.armies[0]?.nodes.find((node) => node.kind === 'unit')).toMatchObject({
      unitId: 'soviet-union-is-2',
      quantity: 2,
    });
  });

  it.each([2, 3])('resolves renamed unit ids in v%i armies and preserves everything else', (version) => {
    const position = { x: 10, y: 20 };
    const nodes = [
      { id: 'root', kind: 'army', label: 'Force', parentId: null, position },
      { id: 'company', kind: 'company', label: 'Company', parentId: 'root', position },
      { id: 'renamed', kind: 'unit', label: 'Guards spearhead', parentId: 'company', position, unitId: 'soviet-is-2', quantity: 3 },
      { id: 'unknown', kind: 'unit', label: 'Lost', parentId: 'root', position, unitId: 'unit-that-never-existed', quantity: 4 },
    ];
    const migrated = migrateArmiesStore({
      _version: version,
      armies: [{ id: 'army', name: 'Force', armyTypeId: 'ussr-stalingrad', savedAt: '2026-05-30T12:00:00.000Z', nodes }],
    });

    expect(migrated?.armies[0]?.nodes).toEqual(
      nodes.map((node) => ({
        ...node,
        position: undefined,
        ...(node.id === 'renamed' && { unitId: 'soviet-union-is-2' }),
      })),
    );
  });

  const current = {
    id: 'army', name: 'Force', armyTypeId: 'custom-german', faction: 'german', pointBudget: 500, year: 1943,
    rulesetVersion: '0.2.0', savedAt: '2026-12-22T12:00:00.000Z',
    nodes: [
      { id: 'root', kind: 'army', label: 'Force', parentId: null },
      { id: 'company', kind: 'company', label: 'Company', parentId: 'root', companyTypeId: 'german-infantry-company' },
      { id: 'unit', kind: 'unit', label: 'Squad', parentId: 'company', unitId: 'german-squad', quantity: 2, slotId: 'rifle-squads' },
    ],
  };

  it('keeps every field of a current army', () => {
    expect(migrateArmiesStore({ _version: 4, armies: [current] })).toEqual({ _version: 4, armies: [current] });
  });

  it('keeps unreadable armies next to the readable ones', () => {
    const broken = { id: 'broken' };
    const first = migrateArmiesStore({ _version: 3, armies: [current, broken] });
    expect(first?.armies).toHaveLength(1);
    expect(first?.unreadable).toEqual([broken]);
    expect(migrateArmiesStore(first)?.unreadable).toEqual([broken]);
  });

  it.each([{ _version: 99, armies: [] }, { armies: [] }, { _version: 4 }, [], null, 'text'])(
    'does not interpret %j as an army store',
    (raw) => expect(migrateArmiesStore(raw)).toBeUndefined(),
  );

  it('reads files with one army or with a backup', () => {
    expect(readArmyFile({ _version: 4, ...current })?.armies).toHaveLength(1);
    expect(readArmyFile({ _version: 4, armies: [current, current, current] })?.armies).toHaveLength(3);
    expect(readArmyFile({ _version: 99, ...current })).toBeUndefined();
  });
});
