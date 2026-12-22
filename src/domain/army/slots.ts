/**
 * Which units can fill a slot of a company type.
 */
import type { SlotCriteria } from '../schema/organisation.ts';
import type { CompanyRule, CompanySlot, FactionId, UnitRole, UnitType } from '../types.ts';

interface Candidate {
  id: string;
  type: UnitType;
  faction: FactionId;
  roles?: readonly UnitRole[];
}

export function unitFitsSlot(unit: Candidate, { accepts }: { accepts: SlotCriteria }, faction: FactionId): boolean {
  const { roles, types, include, exclude } = accepts;
  if (unit.faction !== faction || exclude?.includes(unit.id)) return false;
  if (include?.includes(unit.id)) return true;
  if (!roles && !types) return false;
  return (!types || types.includes(unit.type)) && (!roles || roles.some((role) => unit.roles?.includes(role)));
}

/** Every slot below some rules, at any depth. */
export const slotsOf = (rules: CompanyRule[]): CompanySlot[] =>
  rules.flatMap((rule) => (rule.children ? slotsOf(rule.children) : [rule]));

export const isAvailable = ({ from, to }: { from: number; to: number }, year?: number): boolean =>
  year === undefined || (from <= year && year <= to);
