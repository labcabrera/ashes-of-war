/**
 * Structure of a company of a list: the groups and slots of its type with the units that fill
 * them, and what is wrong with it.
 */
import type { CompanyGroup, CompanyRule, CompanySlot, CompanyType, Unit } from '../types.ts';
import type { CommandPost } from '../schema/organisation.ts';
import { isAvailable, slotsOf, unitFitsSlot } from './slots.ts';
import type { Army, ArmyNode, Catalogue } from './types.ts';

/** One place for one unit. */
export interface SlotPosition {
  kind: 'slot';
  rule: CompanySlot;
  /** Company or group it belongs to. */
  parentId: string;
  /** Position among those of its rule, from 1. */
  number: number;
  mandatory: boolean;
  node?: ArmyNode;
  /** Why the unit should not be there. The slot is kept as it is. */
  misfit?: 'role' | 'year';
}

export interface GroupPosition {
  kind: 'group';
  rule: CompanyGroup;
  parentId: string;
  number: number;
  mandatory: boolean;
  node: ArmyNode;
  /** Whether the company still has enough groups without one of these. */
  removable: boolean;
  children: StructureItem[];
}

/** An optional group that can still be added. */
export interface GroupVacancy {
  kind: 'vacancy';
  rule: CompanyGroup;
  parentId: string;
}

export type StructureItem = SlotPosition | GroupPosition | GroupVacancy;

export function companyStructure(
  army: Pick<Army, 'nodes' | 'year'>,
  parentId: string,
  type: CompanyType,
  units: ReadonlyMap<string, Unit>,
  rules: CompanyRule[] = type.rules,
): StructureItem[] {
  return rules.flatMap((rule): StructureItem[] => {
    const members = army.nodes.filter((node) => node.parentId === parentId && node.slotId === rule.id);
    if (rule.children) {
      return [
        ...members.map((node, index): GroupPosition => ({
          kind: 'group',
          rule,
          parentId,
          number: index + 1,
          mandatory: index < rule.min,
          node,
          removable: members.length > rule.min,
          children: companyStructure(army, node.id, type, units, rule.children),
        })),
        ...(members.length < rule.max ? [{ kind: 'vacancy' as const, rule, parentId }] : []),
      ];
    }
    return Array.from({ length: rule.max }, (_, index): SlotPosition => {
      const node = members[index];
      const unit = units.get(node?.unitId ?? '');
      const fits = !node || (unit && unitFitsSlot(unit, rule, type.faction));
      const misfit = !fits ? 'role' : unit && !isAvailable(unit, army.year) ? 'year' : undefined;
      return { kind: 'slot', rule, parentId, number: index + 1, mandatory: index < rule.min, node, misfit };
    });
  });
}

/** The HQ ability of a unit of a list, by its place in its company. A unit that does not fit there does not have it, nor does any in a free company. */
export function commandPost({ nodes }: Pick<Army, 'nodes'>, node: ArmyNode, { units, companies }: Catalogue): CommandPost | undefined {
  const unit = units.get(node.unitId ?? '');
  let parent = nodes.find(({ id }) => id === node.parentId);
  while (parent && parent.kind !== 'company') parent = nodes.find(({ id }) => id === parent!.parentId);
  const type = companies.get(parent?.companyTypeId ?? '');
  const slot = type && slotsOf(type.rules).find(({ id }) => id === node.slotId);
  return unit && slot && unitFitsSlot(unit, slot, type.faction) ? slot.command : undefined;
}

export interface CompanyProblem {
  position: SlotPosition;
  /** Groups the slot is in, from the outermost. */
  path: GroupPosition[];
  reason: 'missing' | 'role' | 'year';
}

export function structureProblems(items: StructureItem[], path: GroupPosition[] = []): CompanyProblem[] {
  return items.flatMap((item): CompanyProblem[] => {
    if (item.kind === 'group') return structureProblems(item.children, [...path, item]);
    if (item.kind === 'vacancy') return [];
    const reason = item.mandatory && !item.node ? 'missing' : item.misfit;
    return reason ? [{ position: item, path, reason }] : [];
  });
}

/** Problems of every company of a list, in order. Free companies have none. */
export function armyProblems(army: Army, { units, companies }: Catalogue) {
  return army.nodes.flatMap((company) => {
    const type = companies.get(company.companyTypeId ?? '');
    return type
      ? structureProblems(companyStructure(army, company.id, type, units)).map((problem) => ({ ...problem, company, type }))
      : [];
  });
}
