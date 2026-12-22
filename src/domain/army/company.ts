/**
 * Checks a company against the type it follows. A rule with children describes a group, such as
 * a section, so units fill the innermost rules and the limits of the groups multiply theirs.
 */
import type { CompanyType, CompanyUnitRule, Unit } from '../types.ts';
import type { Army, ArmyNode } from './types.ts';

export interface CompanySlot {
  id: string;
  unitType: CompanyUnitRule['unitType'];
  unitId?: string;
  min: number;
  max: number;
}

export interface SlotCheck extends CompanySlot {
  count: number;
  status: 'missing' | 'ok' | 'exceeded';
}

export function companySlots(rules: CompanyUnitRule[], groupMin = 1, groupMax = 1): CompanySlot[] {
  return rules.flatMap(({ id, unitType, unitId, min, max, children }) => {
    const limits = { min: min * groupMin, max: max * groupMax };
    return children?.length ? companySlots(children, limits.min, limits.max) : [{ id, unitType, unitId, ...limits }];
  });
}

export const unitFitsSlot = (unit: Unit, slot: CompanySlot): boolean =>
  slot.unitId ? unit.id === slot.unitId : unit.type === slot.unitType;

/** The company a node belongs to, or the node itself if it is one. */
export function companyOf(army: Army, nodeId: string): ArmyNode | undefined {
  let node = army.nodes.find(({ id }) => id === nodeId);
  while (node && node.kind !== 'company') {
    const { parentId } = node;
    node = army.nodes.find(({ id }) => id === parentId);
  }
  return node;
}

export function checkCompany(army: Army, companyId: string, type: CompanyType): SlotCheck[] {
  const units = army.nodes.filter((node) => node.kind === 'unit' && companyOf(army, node.id)?.id === companyId);
  return companySlots(type.rules).map((slot) => {
    const count = units
      .filter(({ slotId }) => slotId === slot.id)
      .reduce((sum, { quantity = 1 }) => sum + quantity, 0);
    return { ...slot, count, status: count < slot.min ? 'missing' : count > slot.max ? 'exceeded' : 'ok' };
  });
}

/** Slot suggested for a new unit: one below its minimum, else one with room, else any it fits. */
export function suggestSlot(army: Army, companyId: string, type: CompanyType, unit: Unit): string | undefined {
  const slots = checkCompany(army, companyId, type).filter((slot) => unitFitsSlot(unit, slot));
  const slot =
    slots.find(({ count, min }) => count < min) ?? slots.find(({ count, max }) => count < max) ?? slots[0];
  return slot?.id;
}
