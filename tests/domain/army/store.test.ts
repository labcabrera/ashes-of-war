/**
 * Conversion and validation of saved lists of every version.
 */
import { describe, expect, it } from 'vitest';
import { companiesById, ruleset, unitsById } from '../../../src/data/catalogue';
import { armyBudget } from '../../../src/domain/army/budget';
import { armyProblems } from '../../../src/domain/army/company';
import { addCompany, createArmy } from '../../../src/domain/army/edit';
import { migrateArmiesStore, readArmyFile } from '../../../src/domain/army/store';
import type { Army, ArmyNode } from '../../../src/domain/army/types';

const context = { units: unitsById, companies: companiesById, unassignedLabel: 'Unassigned' };
const migrate = (raw: unknown) => migrateArmiesStore(raw, context);
const savedAt = '2026-05-30T12:00:00.000Z';
const position = { x: 10, y: 20 };
const root = { id: 'root', kind: 'army', label: 'Force', parentId: null, position };
const company = (id: string, companyTypeId?: string) => ({ id, kind: 'company', label: id, parentId: 'root', position, companyTypeId });
const unit = (id: string, parentId: string, unitId: string, quantity = 1, slotId?: string) =>
  ({ id, kind: 'unit', label: `My ${id}`, parentId, position, unitId, quantity, slotId });
const listOf = (...nodes: object[]) =>
  ({ id: 'army', name: 'Force', armyTypeId: 'custom-german', faction: 'german', savedAt, nodes: [root, ...nodes] });
const convert = (...nodes: object[]) => migrate({ _version: 4, armies: [listOf(...nodes)] })!.armies[0]!;

/** Units per label, wherever they are. */
const totals = (nodes: Array<Partial<ArmyNode>>) => {
  const result: Record<string, number> = {};
  for (const { kind, label, unitId, quantity = 0 } of nodes) {
    if (kind === 'unit') result[`${label} ${unitId}`] = (result[`${label} ${unitId}`] ?? 0) + quantity;
  }
  return result;
};
const namesOf = ({ nodes }: Army) => nodes.filter(({ kind }) => kind === 'company').map(({ label }) => label);
const unitsIn = ({ nodes }: Army, label: string) => {
  const parent = nodes.find((node) => node.kind === 'company' && node.label === label);
  return nodes.filter(({ parentId }) => parentId === parent?.id);
};

const infantry = 'german-infantry-company';
const squad = 'german-wehrmacht-grenadier-squad';

describe('lists without company types', () => {
  it('become free lists from version 1', () => {
    const units = [{ unitId: 'soviet-is-2', quantity: 2 }, { unitId: 'unit-b', quantity: 1 }];
    const migrated = migrate({ _version: 1, armies: [{ id: 'a', name: 'Legacy', armyTypeId: 'ussr-stalingrad', units, savedAt }] });
    expect(migrated?._version).toBe(6);
    expect(migrated?.armies[0]).toMatchObject({
      mode: 'free', faction: 'soviet-union', pointBudget: 1000,
      nodes: [{ kind: 'army' }, { kind: 'company' }, { unitId: 'soviet-union-is-2', quantity: 2 }, { unitId: 'unit-b', quantity: 1 }],
    });
  });

  it.each([2, 3, 4])('become free lists from version %i, with every unit in one place', (_version) => {
    const nodes = [
      company('c'), { id: 'p', kind: 'platoon', label: 'P', parentId: 'c' }, { id: 's', kind: 'section', label: 'S', parentId: 'p' },
      unit('u1', 's', 'soviet-is-2', 3), unit('u2', 'root', 'unit-that-never-existed', 4),
    ];
    const army = migrate({ _version, armies: [listOf(...nodes)] })!.armies[0]!;
    expect(army.mode).toBe('free');
    expect(army.nodes.map(({ kind }) => kind)).toEqual(['army', 'company', 'unit', 'unit']);
    expect(totals(army.nodes)).toEqual({ 'My u1 soviet-union-is-2': 3, 'My u2 unit-that-never-existed': 4 });
    expect(new Set(army.nodes.slice(2).map(({ parentId }) => parentId))).toEqual(new Set(['c']));
  });

  it('keep the names of several companies', () => {
    const army = convert(company('First'), company('Second'), unit('u1', 'First', squad), unit('u2', 'Second', squad));
    expect(army.mode).toBe('companies');
    expect(namesOf(army)).toEqual(['First', 'Second']);
    expect(unitsIn(army, 'Second')).toMatchObject([{ id: 'u2' }]);
  });
});

describe('lists with company types', () => {
  it('put the units in slots, their own first, and the rest aside', () => {
    const nodes = [
      company('First', infantry),
      unit('hq', 'First', 'german-kompanietrupp', 1, 'company-hq'),
      unit('squads', 'First', squad, 6, 'rifle-squads'),
      unit('tiger', 'First', 'german-tiger-i', 2),
      unit('loose', 'root', squad),
    ];
    const army = convert(...nodes);
    expect(namesOf(army)).toEqual(['First', 'Unassigned']);
    expect(unitsIn(army, 'Unassigned')).toMatchObject([{ id: 'loose', quantity: 1 }, { id: 'tiger', quantity: 2 }]);
    // Two sections of two are mandatory, so they are complete before the optional third squads.
    expect(armyProblems(army, context)).toEqual([]);
    expect(army.nodes.filter(({ slotId }) => slotId === 'rifle-sections')).toHaveLength(2);
    expect(totals(army.nodes)).toEqual(totals(nodes as Array<Partial<ArmyNode>>));
  });

  it('open groups up to the maximum and never create more nodes than places', () => {
    const quantity = Number.MAX_SAFE_INTEGER;
    const army = convert(company('First', infantry), unit('horde', 'First', squad, quantity));
    expect(army.nodes.filter(({ slotId }) => slotId === 'rifle-sections')).toHaveLength(3);
    expect(army.nodes.filter(({ slotId }) => slotId === 'rifle-squads')).toHaveLength(9);
    expect(unitsIn(army, 'Unassigned')).toMatchObject([{ quantity: quantity - 9 }]);
    expect(new Set(army.nodes.map(({ id }) => id)).size).toBe(army.nodes.length);
  });

  it('do not split a quantity that is not a whole number', () => {
    const army = convert(company('First', infantry), unit('odd', 'First', squad, 1.5));
    expect(unitsIn(army, 'Unassigned')).toMatchObject([{ id: 'odd', quantity: 1.5 }]);
  });

  it('keep the units of a company of an unknown type', () => {
    const army = convert(company('Gone', 'german-ski-company'), unit('u', 'Gone', squad, 3, 'skis'));
    expect(army.nodes[1]).toMatchObject({ companyTypeId: 'german-ski-company' });
    expect(unitsIn(army, 'Gone')).toMatchObject([{ quantity: 3 }]);
  });

  it('cost the same as before', () => {
    const nodes = [
      company('A', infantry), company('B', 'german-panzergrenadier-company'), { id: 'p', kind: 'platoon', label: 'P', parentId: 'B' },
      ...[...unitsById.values()].filter(({ faction }) => faction === 'german').map(({ id }, index) =>
        unit(`u${index}`, ['root', 'A', 'B', 'p'][index % 4]!, id, (index % 5) + 1)),
    ];
    const before = armyBudget(listOf(...nodes) as unknown as Army, unitsById, ruleset);
    const after = convert(...nodes);
    expect(armyBudget(after, unitsById, ruleset)).toEqual(before);
    expect(totals(after.nodes)).toEqual(totals(nodes as Array<Partial<ArmyNode>>));
  });
});

describe('lists of the current version', () => {
  const migrated = migrate({ _version: 4, armies: [listOf(company('First', infantry), unit('u', 'First', squad, 12))] });

  it('do not change when loaded again', () => {
    const saved = JSON.parse(JSON.stringify(migrated));
    expect(JSON.parse(JSON.stringify(migrate(saved)))).toEqual(saved);
    const free = createArmy('german', { name: 'Free', pointBudget: 500, year: 1943 }, 'free');
    const empty = createArmy('german', { name: 'Companies', pointBudget: 500 }, 'companies');
    const single = addCompany(empty);
    expect(migrate({ _version: 5, armies: [free, empty, single] })?.armies).toEqual([free, empty, single]);
  });

  it('keep a unit that no longer qualifies in its slot', () => {
    const army = migrated!.armies[0]!;
    const group = army.nodes.find(({ slotId }) => slotId === 'company-hq')!;
    const hq: ArmyNode = { id: 'x', kind: 'unit', label: '', parentId: group.id, slotId: 'company-command-stand', unitId: 'german-sniper-01', quantity: 1 };
    const loaded = migrate({ _version: 5, armies: [{ ...army, nodes: [...army.nodes, hq] }] })!.armies[0]!;
    expect(loaded.nodes.find(({ id }) => id === 'x')).toEqual({ ...hq, label: '' });
    expect(armyProblems(loaded, context).map(({ reason }) => reason)).toEqual(['role']);
  });

  it('get the headquarters when they were saved with their command directly in the company', () => {
    const saved = [
      company('First', infantry), unit('hq', 'First', 'german-kompanietrupp', 1, 'company-hq'),
      company('Tanks', 'german-tank-company'), unit('command', 'Tanks', 'german-tiger-i', 1, 'command-tank'),
    ];
    const { nodes } = migrate({ _version: 5, armies: [{ ...listOf(...saved), mode: 'companies' }] })!.armies[0]!;
    const groupOf = (id: string) => nodes.find((node) => node.id === nodes.find((one) => one.id === id)?.parentId);
    expect(nodes.find(({ id }) => id === 'hq')).toMatchObject({ slotId: 'company-command-stand' });
    expect(groupOf('hq')).toMatchObject({ slotId: 'company-hq', parentId: 'First' });
    expect(nodes.find(({ id }) => id === 'command')).toMatchObject({ slotId: 'command-tank' });
    expect(groupOf('command')).toMatchObject({ slotId: 'company-hq', parentId: 'Tanks' });
    expect(totals(nodes)).toEqual(totals(saved as Array<Partial<ArmyNode>>));
  });

  it('get back mandatory groups and find a place for the units of removed slots', () => {
    const value = addCompany(createArmy('german', { name: 'Force', pointBudget: 500 }, 'companies'), companiesById.get(infantry));
    const companyId = value.nodes[1]!.id;
    const old: ArmyNode = { id: 'old', kind: 'unit', label: '', parentId: companyId, slotId: 'removed-slot', unitId: squad, quantity: 1 };
    const loaded = migrate({ _version: 5, armies: [{ ...value, nodes: [...value.nodes.slice(0, 2), old] }] })!.armies[0]!;
    expect(loaded.nodes.filter(({ slotId }) => slotId === 'rifle-sections')).toHaveLength(2);
    expect(loaded.nodes.find(({ id }) => id === 'old')).toMatchObject({ slotId: 'rifle-squads' });
  });
});

describe('unreadable data', () => {
  it('rejects cyclic parent relations', () => {
    const nodes = [{ ...company('a'), parentId: 'b' }, { ...company('b'), parentId: 'a' }];
    const migrated = migrate({ _version: 2, armies: [listOf(...nodes)] });
    expect(migrated?.armies).toEqual([]);
    expect(migrated?.unreadable).toMatchObject([{ id: 'army' }]);
  });

  it('is kept next to the readable lists', () => {
    const broken = { id: 'broken' };
    const first = migrate({ _version: 3, armies: [listOf(), broken] });
    expect(first?.armies).toHaveLength(1);
    expect(first?.unreadable).toEqual([broken]);
    expect(migrate(first)?.unreadable).toEqual([broken]);
  });

  it.each([{ _version: 99, armies: [] }, { armies: [] }, { _version: 5 }, [], null, 'text'])(
    'does not interpret %j as an army store',
    (raw) => expect(migrate(raw)).toBeUndefined(),
  );

  it('reads files with one army or with a backup', () => {
    expect(readArmyFile({ _version: 4, ...listOf() }, context)?.armies).toHaveLength(1);
    expect(readArmyFile({ _version: 4, armies: [listOf(), listOf(), listOf()] }, context)?.armies).toHaveLength(3);
    expect(readArmyFile({ _version: 99, ...listOf() }, context)).toBeUndefined();
  });
});

it('version 6 adds the player, and lists of version 5 stay as they were', () => {
  const list = createArmy('german', { name: 'Force', player: 'Ana', pointBudget: 500 }, 'companies');
  expect(migrate({ _version: 6, armies: [list] })?.armies[0]).toMatchObject({ player: 'Ana', mode: 'companies' });
  const earlier = { ...list, player: undefined };
  const [army] = migrate({ _version: 5, armies: [earlier] })!.armies;
  expect(army).toEqual(earlier);
  expect(army!.mode).toBe('companies');
  // A name that is not a text does not make the list unreadable.
  expect(migrate({ _version: 6, armies: [{ ...list, player: 3 }] })?.armies[0]!.player).toBeUndefined();
});
