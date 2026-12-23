/**
 * Reads saved and exported armies of every storage version and converts them to the current one.
 * Whatever cannot be understood is handed back to the caller, never dropped in silence.
 */
import { v4 as uuidv4 } from 'uuid';
import type { FactionId } from '../types.ts';
import { arrangeArmy, type MigrationContext } from './arrange.ts';
import { DEFAULT_POINT_BUDGET } from './budget.ts';
import type { Army, ArmyNode } from './types.ts';
import { resolveUnitId } from './unit-ids.ts';

export const ARMIES_SCHEMA_VERSION = 6;
/** Version 6 only added the name of the player to version 5. */
const CURRENT_VERSIONS: readonly unknown[] = [5, ARMIES_SCHEMA_VERSION];

/** Army types offered until version 2, whose armies did not store their faction. */
const LEGACY_ARMY_TYPE_FACTIONS: Readonly<Record<string, FactionId>> = {
  'de-early-war': 'german',
  'ussr-stalingrad': 'soviet-union',
};

export interface ArmiesStore {
  _version: typeof ARMIES_SCHEMA_VERSION;
  armies: Army[];
  /** Armies that could not be read, kept as they were until the user discards them. */
  unreadable?: unknown[];
}

interface LegacyArmy {
  id: string;
  name: string;
  armyTypeId: string;
  units: Array<{ unitId?: unknown; quantity?: unknown }>;
  savedAt?: string;
}

/** Until version 4 groups were platoons and sections, with a name instead of a slot. */
const nodeKinds: ReadonlySet<unknown> = new Set(['army', 'company', 'group', 'platoon', 'section', 'unit']);

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

function isLegacyArmy(value: unknown): value is LegacyArmy {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.armyTypeId === 'string' &&
    Array.isArray(value.units) &&
    value.units.every(isObject)
  );
}

function isNode(value: unknown): value is ArmyNode {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    nodeKinds.has(value.kind) &&
    typeof value.label === 'string' &&
    (value.parentId === null || typeof value.parentId === 'string') &&
    (value.kind !== 'unit' ||
      (typeof value.unitId === 'string' && typeof value.quantity === 'number' && value.quantity >= 1))
  );
}

function isValidHierarchy(nodes: ArmyNode[]): boolean {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const roots = nodes.filter((node) => node.kind === 'army');
  if (roots.length !== 1 || roots[0]?.parentId !== null || byId.size !== nodes.length) return false;

  return nodes.every((node) => {
    const visited = new Set<string>();
    let current = node;
    while (current.parentId !== null) {
      const parent = byId.get(current.parentId);
      if (!parent || parent.kind === 'unit' || visited.has(current.id)) return false;
      visited.add(current.id);
      current = parent;
    }
    return current === roots[0];
  });
}

function isArmy(value: unknown): value is Army {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.armyTypeId === 'string' &&
    (value.faction === undefined || typeof value.faction === 'string') &&
    (value.pointBudget === undefined || (Number.isFinite(value.pointBudget) && Number(value.pointBudget) > 0)) &&
    Array.isArray(value.nodes) &&
    value.nodes.every(isNode) &&
    isValidHierarchy(value.nodes)
  );
}

const optionalText = (value: unknown) => (typeof value === 'string' ? value : undefined);

/** Keeps the known fields only, which drops the unused `position` of versions 2 and 3. */
function normalizeNode({ id, kind, label, parentId, unitId, quantity, slotId, companyTypeId }: ArmyNode): ArmyNode {
  if (kind === 'unit') {
    return { id, kind, label, parentId, unitId: resolveUnitId(unitId ?? ''), quantity, slotId: optionalText(slotId) };
  }
  if (kind === 'group') return { id, kind, label, parentId, slotId: optionalText(slotId) };
  return { id, kind, label, parentId, companyTypeId: optionalText(companyTypeId) };
}

function normalizeArmy(army: Army, isCurrent: boolean, context: MigrationContext): Army {
  const { id, name, armyTypeId, faction, pointBudget, year, rulesetVersion, nodes, savedAt } = army;
  const mode = isCurrent ? (army.mode === 'companies' ? 'companies' : 'free') : undefined;
  const normalized = {
    id,
    name,
    player: optionalText(army.player),
    armyTypeId,
    faction: faction ?? LEGACY_ARMY_TYPE_FACTIONS[armyTypeId],
    pointBudget: pointBudget ?? DEFAULT_POINT_BUDGET,
    year: Number.isInteger(year) ? year : undefined,
    rulesetVersion: optionalText(rulesetVersion),
    nodes: nodes.map(normalizeNode),
    savedAt: optionalText(savedAt) ?? new Date().toISOString(),
  };
  return arrangeArmy(normalized, mode, context);
}

/** Version 1 stored a plain list of units: they go into a single company. */
function fromLegacyArmy({ id, name, armyTypeId, units, savedAt }: LegacyArmy): Omit<Army, 'mode'> {
  const rootId = uuidv4();
  const companyId = uuidv4();
  return {
    id,
    name,
    armyTypeId,
    nodes: [
      { id: rootId, kind: 'army', label: name, parentId: null },
      { id: companyId, kind: 'company', label: '', parentId: rootId },
      ...units.flatMap(({ unitId, quantity }): ArmyNode[] =>
        typeof unitId === 'string' && typeof quantity === 'number' && quantity > 0
          ? [{ id: uuidv4(), kind: 'unit', label: '', parentId: companyId, unitId, quantity }]
          : [],
      ),
    ],
    savedAt: optionalText(savedAt) ?? new Date().toISOString(),
  };
}

/** Returns undefined when the data as a whole is not an army store of a known version. */
export function migrateArmiesStore(raw: unknown, context: MigrationContext): ArmiesStore | undefined {
  if (!isObject(raw) || !Array.isArray(raw.armies)) return undefined;
  const { _version: version, armies: stored } = raw;
  const isLegacy = version === 1;
  if (!isLegacy && version !== 2 && version !== 3 && version !== 4 && !CURRENT_VERSIONS.includes(version)) return undefined;

  const armies: Army[] = [];
  const unreadable: unknown[] = Array.isArray(raw.unreadable) ? [...raw.unreadable] : [];
  for (const value of stored as unknown[]) {
    const army = isLegacy && isLegacyArmy(value) ? fromLegacyArmy(value) : value;
    if (isArmy(army)) armies.push(normalizeArmy(army, CURRENT_VERSIONS.includes(version), context));
    else unreadable.push(value);
  }
  return { _version: ARMIES_SCHEMA_VERSION, armies, ...(unreadable.length > 0 && { unreadable }) };
}

/** Reads an exported file: one army, or a backup with several. */
export function readArmyFile(raw: unknown, context: MigrationContext): ArmiesStore | undefined {
  if (!isObject(raw)) return undefined;
  return migrateArmiesStore(Array.isArray(raw.armies) ? raw : { _version: raw._version, armies: [raw] }, context);
}
