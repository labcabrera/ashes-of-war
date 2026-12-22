/**
 * Gives the nodes of a list the structure the application works with: lists of versions before 5,
 * and lists whose company types have changed since they were saved. No unit is ever lost.
 */
import { v4 as uuidv4 } from 'uuid';
import type { CompanyRule, CompanyType, Unit } from '../types.ts';
import { addGroup, missingGroups } from './edit.ts';
import { companyStructure, type SlotPosition, type StructureItem } from './company.ts';
import { slotsOf, unitFitsSlot } from './slots.ts';
import type { Army, ArmyMode, ArmyNode, Catalogue } from './types.ts';

export interface MigrationContext extends Catalogue {
  /** Name of the free company for units without a place, in the language of the user. */
  unassignedLabel: string;
}

const freePositions = (items: StructureItem[]): SlotPosition[] =>
  items.flatMap((item) => {
    if (item.kind === 'group') return freePositions(item.children);
    return item.kind === 'slot' && !item.node ? [item] : [];
  });

const vacancies = (items: StructureItem[]): Array<Extract<StructureItem, { kind: 'vacancy' }>> =>
  items.flatMap((item) => (item.kind === 'group' ? vacancies(item.children) : item.kind === 'vacancy' ? [item] : []));

/** Free place for a unit: mandatory ones first, and only then those of groups yet to be added. */
function findPlace(army: Army, companyId: string, type: CompanyType, unit: Unit, accepts: (slotId: string) => boolean, catalogue: Catalogue) {
  let current = army;
  for (;;) {
    const structure = companyStructure(current, companyId, type, catalogue.units);
    const fits = (rule: SlotPosition['rule']) => accepts(rule.id) && unitFitsSlot(unit, rule, type.faction);
    const free = freePositions(structure).filter(({ rule }) => fits(rule));
    const place = free.find(({ mandatory }) => mandatory) ?? free[0];
    if (place) return { army: current, place };
    const vacancy = vacancies(structure).find(({ rule }) => slotsOf(rule.children).some(fits));
    if (!vacancy) return undefined;
    current = addGroup(current, vacancy.parentId, vacancy.rule.id, catalogue);
  }
}

/** Nodes of a company that already are where its type expects them. */
function wellPlaced(nodes: ArmyNode[], parentId: string, rules: CompanyRule[]): ArmyNode[] {
  return rules.flatMap((rule) => {
    const kind = rule.children ? 'group' : 'unit';
    return nodes
      .filter((node) => node.parentId === parentId && node.slotId === rule.id && node.kind === kind && (node.quantity ?? 1) === 1)
      .slice(0, rule.max)
      .flatMap((node) => [node, ...wellPlaced(nodes, node.id, rule.children ?? [])]);
  });
}

/** `mode` is only given for lists that already have the current structure. */
export function arrangeArmy(army: Omit<Army, 'mode'>, mode: ArmyMode | undefined, context: MigrationContext): Army {
  const byId = new Map(army.nodes.map((node) => [node.id, node]));
  const root = army.nodes.find(({ kind }) => kind === 'army')!;
  const companies = army.nodes.filter(({ kind }) => kind === 'company');
  const units = army.nodes.filter(({ kind }) => kind === 'unit');
  const companyOf = (node: ArmyNode): string | undefined => {
    let parent = byId.get(node.parentId ?? '');
    while (parent && parent.kind !== 'company') parent = byId.get(parent.parentId ?? '');
    return parent?.id;
  };
  /** The unit directly below a company, in no slot. */
  const looseIn = (parentId: string, node: ArmyNode): ArmyNode => ({ ...node, parentId, slotId: undefined });

  if (companies.length <= 1 && !companies[0]?.companyTypeId && mode !== 'companies') {
    const company: ArmyNode = { ...(companies[0] ?? { id: uuidv4(), kind: 'company' }), label: '', parentId: root.id };
    return { ...army, mode: 'free', nodes: [root, company, ...units.map((node) => looseIn(company.id, node))] };
  }

  let result: Army = { ...army, mode: 'companies', nodes: [root] };
  const unassigned = units.filter((node) => !companyOf(node));
  for (const company of companies) {
    const members = units.filter((node) => companyOf(node) === company.id);
    const type = context.companies.get(company.companyTypeId ?? '');
    result = { ...result, nodes: [...result.nodes, { ...company, parentId: root.id }] };
    if (!type) {
      result = { ...result, nodes: [...result.nodes, ...members.map((node) => looseIn(company.id, node))] };
      continue;
    }

    const kept = new Set(mode ? wellPlaced(army.nodes, company.id, type.rules) : []);
    const placed = army.nodes.filter((node) => kept.has(node));
    result = { ...result, nodes: [...result.nodes, ...placed, ...missingGroups(placed, company.id, type.rules)] };
    for (const node of members.filter((member) => !kept.has(member))) {
      const unit = context.units.get(node.unitId ?? '');
      let quantity = node.quantity ?? 1;
      // One node per place, and only while there are places: a stored quantity can be any number.
      while (unit && Number.isInteger(quantity) && quantity > 0) {
        const found =
          findPlace(result, company.id, type, unit, (slotId) => slotId === node.slotId, context) ??
          findPlace(result, company.id, type, unit, () => true, context);
        if (!found) break;
        const { parentId, rule } = found.place;
        const id = quantity === (node.quantity ?? 1) ? node.id : uuidv4();
        result = { ...found.army, nodes: [...found.army.nodes, { ...node, id, parentId, slotId: rule.id, quantity: 1 }] };
        quantity -= 1;
      }
      if (quantity > 0) unassigned.push({ ...node, id: quantity === (node.quantity ?? 1) ? node.id : uuidv4(), quantity });
    }
  }
  if (unassigned.length > 0) {
    const company: ArmyNode = { id: uuidv4(), kind: 'company', label: context.unassignedLabel, parentId: root.id };
    result = { ...result, nodes: [...result.nodes, company, ...unassigned.map((node) => looseIn(company.id, node))] };
  }
  return result;
}
