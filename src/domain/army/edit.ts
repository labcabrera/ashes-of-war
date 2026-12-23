/**
 * Changes to an army. Every function returns a new army and leaves the original untouched.
 */
import { v4 as uuidv4 } from 'uuid';
import type { CompanyRule, CompanyType, FactionId } from '../types.ts';
import type { Army, ArmyMode, ArmyNode, Catalogue } from './types.ts';

export interface ArmySettings {
  name: string;
  player?: string;
  pointBudget: number;
  year?: number;
}

export interface NodeChanges {
  label: string;
  quantity?: number;
}

const wholeNumber = (value: number) => Math.max(1, Math.floor(value) || 1);

export function createArmy(faction: FactionId, { name, player, pointBudget, year }: ArmySettings, mode: ArmyMode): Army {
  const root: ArmyNode = { id: uuidv4(), kind: 'army', label: name, parentId: null };
  return {
    id: uuidv4(),
    name,
    player: player || undefined,
    mode,
    armyTypeId: `custom-${faction}`,
    faction,
    pointBudget: wholeNumber(pointBudget),
    year,
    nodes: mode === 'free' ? [root, { id: uuidv4(), kind: 'company', label: '', parentId: root.id }] : [root],
    savedAt: new Date().toISOString(),
  };
}

export function changeSettings(army: Army, { name, player, pointBudget, year }: ArmySettings): Army {
  return {
    ...army,
    name,
    player: player || undefined,
    pointBudget: wholeNumber(pointBudget),
    year,
    nodes: army.nodes.map((node) => (node.kind === 'army' ? { ...node, label: name } : node)),
  };
}

/** Turns a free list into one of companies. Its units stay in a free company. */
export const toCompanies = (army: Army): Army => (army.mode === 'companies' ? army : { ...army, mode: 'companies' });

/** The same army with new ids, so that it can live next to the original. */
export function copyArmy(army: Army, name = army.name): Army {
  const ids = new Map(army.nodes.map(({ id }) => [id, uuidv4()]));
  return {
    ...army,
    id: uuidv4(),
    name,
    nodes: army.nodes.map((node) => ({
      ...node,
      id: ids.get(node.id) ?? node.id,
      label: node.kind === 'army' ? name : node.label,
      parentId: node.parentId && (ids.get(node.parentId) ?? null),
    })),
  };
}

/** The groups that are mandatory below a company or group and do not exist yet, with their own. */
export function missingGroups(nodes: ArmyNode[], parentId: string, rules: CompanyRule[]): ArmyNode[] {
  return rules.flatMap(({ id: slotId, min, children }) => {
    if (!children) return [];
    const existing = nodes.filter((node) => node.parentId === parentId && node.slotId === slotId);
    const added = Array.from({ length: Math.max(0, min - existing.length) }, (): ArmyNode => ({
      id: uuidv4(), kind: 'group', label: '', parentId, slotId,
    }));
    return [...added, ...[...existing, ...added].flatMap(({ id }) => missingGroups(nodes, id, children))];
  });
}

/** Adds a company with its mandatory groups, or a free company if there is no type. */
export function addCompany(army: Army, type?: CompanyType): Army {
  const root = army.nodes.find(({ kind }) => kind === 'army');
  if (!root || army.mode !== 'companies') return army;
  const company: ArmyNode = { id: uuidv4(), kind: 'company', label: '', parentId: root.id, companyTypeId: type?.id };
  return { ...army, nodes: [...army.nodes, company, ...missingGroups([], company.id, type?.rules ?? [])] };
}

/** Company type a node belongs to, and the rules for what is directly below the node. */
function rulesBelow(army: Army, nodeId: string, companies: Catalogue['companies']): CompanyRule[] {
  const node = army.nodes.find(({ id }) => id === nodeId);
  if (node?.kind === 'company') return companies.get(node.companyTypeId ?? '')?.rules ?? [];
  if (node?.kind !== 'group' || !node.parentId) return [];
  return rulesBelow(army, node.parentId, companies).find(({ id }) => id === node.slotId)?.children ?? [];
}

export function addGroup(army: Army, parentId: string, slotId: string, { companies }: Catalogue): Army {
  const rule = rulesBelow(army, parentId, companies).find(({ id }) => id === slotId);
  const count = army.nodes.filter((node) => node.parentId === parentId && node.slotId === slotId).length;
  if (!rule?.children || count >= rule.max) return army;
  const group: ArmyNode = { id: uuidv4(), kind: 'group', label: '', parentId, slotId };
  return { ...army, nodes: [...army.nodes, group, ...missingGroups([], group.id, rule.children)] };
}

/** Puts a unit in a slot, in the place of another one if `replacedId` is given. */
export function fillSlot(
  army: Army,
  { parentId, slotId, replacedId }: { parentId: string; slotId: string; replacedId?: string },
  unitId: string,
  { units, companies }: Catalogue,
): Army {
  const rule = rulesBelow(army, parentId, companies).find(({ id }) => id === slotId);
  const members = army.nodes.filter((node) => node.parentId === parentId && node.slotId === slotId);
  if (!rule?.accepts || !units.has(unitId)) return army;
  if (replacedId) {
    if (!members.some(({ id }) => id === replacedId)) return army;
    return {
      ...army,
      nodes: army.nodes.map((node) => (node.id === replacedId ? { ...node, unitId, label: '' } : node)),
    };
  }
  if (members.length >= rule.max) return army;
  const added: ArmyNode = { id: uuidv4(), kind: 'unit', label: '', parentId, slotId, unitId, quantity: 1 };
  return { ...army, nodes: [...army.nodes, added] };
}

/** Adds one unit to a company without structure. Adding the same one again raises its quantity. */
export function addUnit(army: Army, companyId: string, unitId: string, { units, companies }: Catalogue): Army {
  const company = army.nodes.find(({ id }) => id === companyId);
  const unit = units.get(unitId);
  if (!unit || company?.kind !== 'company' || companies.has(company.companyTypeId ?? '')) return army;
  const same = army.nodes.find(
    (node) => node.parentId === companyId && node.unitId === unitId && (!node.label || node.label === unit.name),
  );
  return {
    ...army,
    nodes: same
      ? army.nodes.map((node) => (node === same ? { ...node, quantity: (node.quantity ?? 1) + 1 } : node))
      : [...army.nodes, { id: uuidv4(), kind: 'unit', label: '', parentId: companyId, unitId, quantity: 1 }],
  };
}

/** Changes the name of a company or unit, and the quantity of a unit outside a slot. */
export function updateNode(army: Army, nodeId: string, { label, quantity }: NodeChanges): Army {
  const current = army.nodes.find(({ id }) => id === nodeId);
  if (!current || current.kind === 'army') return army;
  const updated: ArmyNode = { ...current, label };
  if (current.kind === 'unit' && !current.slotId) updated.quantity = wholeNumber(quantity ?? current.quantity ?? 1);
  return { ...army, nodes: army.nodes.map((node) => (node === current ? updated : node)) };
}

/** A node and everything below it. */
export function branch(nodes: ArmyNode[], nodeId: string): ArmyNode[] {
  const ids = new Set([nodeId]);
  let size = 0;
  while (size !== ids.size) {
    size = ids.size;
    for (const { id, parentId } of nodes) if (parentId && ids.has(parentId)) ids.add(id);
  }
  return nodes.filter(({ id }) => ids.has(id));
}

/** Removes a node and everything below it. The army node cannot be removed. */
export function deleteNode(army: Army, nodeId: string): Army {
  if (army.nodes.some(({ id, kind }) => id === nodeId && kind === 'army')) return army;
  const removed = new Set(branch(army.nodes, nodeId));
  return { ...army, nodes: army.nodes.filter((node) => !removed.has(node)) };
}
