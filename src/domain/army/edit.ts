/**
 * Changes to an army. Every function returns a new army and leaves the original untouched.
 */
import { v4 as uuidv4 } from 'uuid';
import type { CompanyType, FactionId, Unit } from '../types.ts';
import { companyOf, suggestSlot } from './company.ts';
import type { Army, ArmyNode, FormationKind } from './types.ts';

export interface Catalogue {
  units: ReadonlyMap<string, Unit>;
  companies: ReadonlyMap<string, CompanyType>;
}

export interface ArmySettings {
  name: string;
  pointBudget: number;
  year?: number;
}

export interface NodeChanges {
  label: string;
  quantity?: number;
  slotId?: string;
  companyTypeId?: string;
}

const wholeNumber = (value: number) => Math.max(1, Math.floor(value) || 1);

export function createArmy(faction: FactionId, { name, pointBudget, year }: ArmySettings): Army {
  return {
    id: uuidv4(),
    name,
    armyTypeId: `custom-${faction}`,
    faction,
    pointBudget: wholeNumber(pointBudget),
    year,
    nodes: [{ id: uuidv4(), kind: 'army', label: name, parentId: null }],
    savedAt: new Date().toISOString(),
  };
}

export function changeSettings(army: Army, { name, pointBudget, year }: ArmySettings): Army {
  return {
    ...army,
    name,
    pointBudget: wholeNumber(pointBudget),
    year,
    nodes: army.nodes.map((node) => (node.kind === 'army' ? { ...node, label: name } : node)),
  };
}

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

const canHaveChildren = (army: Army, nodeId: string) =>
  army.nodes.some(({ id, kind }) => id === nodeId && kind !== 'unit');

export function addFormation(
  army: Army,
  parentId: string,
  formation: { kind: FormationKind; label: string; companyTypeId?: string },
): Army {
  if (!canHaveChildren(army, parentId)) return army;
  return { ...army, nodes: [...army.nodes, { id: uuidv4(), parentId, ...formation }] };
}

/** Puts a unit in the slot of its company that needs it most, if the company follows a type. */
function withSuggestedSlot(army: Army, node: ArmyNode, catalogue: Catalogue): ArmyNode {
  const company = node.parentId ? companyOf(army, node.parentId) : undefined;
  const type = catalogue.companies.get(company?.companyTypeId ?? '');
  const unit = catalogue.units.get(node.unitId ?? '');
  return { ...node, slotId: company && type && unit ? suggestSlot(army, company.id, type, unit) : undefined };
}

/** Adds one unit. Adding the same one again to an element raises its quantity. */
export function addUnit(army: Army, parentId: string, unitId: string, catalogue: Catalogue): Army {
  const unit = catalogue.units.get(unitId);
  if (!unit || !canHaveChildren(army, parentId)) return army;
  const added = withSuggestedSlot(
    army,
    { id: uuidv4(), kind: 'unit', label: unit.name, parentId, unitId, quantity: 1 },
    catalogue,
  );
  const same = army.nodes.find(
    (node) =>
      node.parentId === parentId &&
      node.unitId === unitId &&
      node.slotId === added.slotId &&
      node.label === unit.name,
  );
  return {
    ...army,
    nodes: same
      ? army.nodes.map((node) => (node === same ? { ...node, quantity: (node.quantity ?? 1) + 1 } : node))
      : [...army.nodes, added],
  };
}

export function updateNode(army: Army, nodeId: string, changes: NodeChanges, catalogue: Catalogue): Army {
  const current = army.nodes.find(({ id }) => id === nodeId);
  if (!current || current.kind === 'army') return army;

  const updated: ArmyNode = { ...current, label: changes.label };
  if (current.kind === 'unit') {
    updated.quantity = wholeNumber(changes.quantity ?? current.quantity ?? 1);
    updated.slotId = changes.slotId;
  }
  if (current.kind === 'company') updated.companyTypeId = changes.companyTypeId;
  const next = { ...army, nodes: army.nodes.map((node) => (node === current ? updated : node)) };
  if (updated.companyTypeId === current.companyTypeId) return next;

  // The slots of the previous type mean nothing in the new one: place every unit again.
  const isMember = (node: ArmyNode) => node.kind === 'unit' && companyOf(next, node.id)?.id === nodeId;
  const cleared = next.nodes.map((node) => (isMember(node) ? { ...node, slotId: undefined } : node));
  return cleared.filter(isMember).reduce<Army>(
    (result, member) => ({
      ...result,
      nodes: result.nodes.map((node) => (node.id === member.id ? withSuggestedSlot(result, node, catalogue) : node)),
    }),
    { ...next, nodes: cleared },
  );
}

/** Removes a node and everything below it. The army node cannot be removed. */
export function deleteNode(army: Army, nodeId: string): Army {
  if (army.nodes.some(({ id, kind }) => id === nodeId && kind === 'army')) return army;
  const removed = new Set([nodeId]);
  let size = 0;
  while (size !== removed.size) {
    size = removed.size;
    for (const { id, parentId } of army.nodes) if (parentId && removed.has(parentId)) removed.add(id);
  }
  return { ...army, nodes: army.nodes.filter(({ id }) => !removed.has(id)) };
}
