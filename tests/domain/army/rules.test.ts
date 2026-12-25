/**
 * Limits, company structure and changes of an army.
 */
import { describe, expect, it } from 'vitest';
import { companiesById, ruleset, unitsById } from '../../../src/data/catalogue';
import { armyBudget } from '../../../src/domain/army/budget';
import { armyProblems, companyStructure, type GroupPosition } from '../../../src/domain/army/company';
import {
  addCompany, addGroup, addUnit, changeSettings, copyArmy, createArmy, deleteNode, fillSlot, toCompanies, updateNode,
} from '../../../src/domain/army/edit';
import type { Army, ArmyMode } from '../../../src/domain/army/types';
import { slotsOf } from '../../../src/domain/army/slots';
import type { CompanyRule, FactionId } from '../../../src/domain/types';

const catalogue = { units: unitsById, companies: companiesById };
const infantry = companiesById.get('german-infantry-company')!;
const squad = 'german-wehrmacht-grenadier-squad';
const army = (faction: FactionId, pointBudget = 1000, mode: ArmyMode = 'free') =>
  createArmy(faction, { name: 'Force', pointBudget }, mode);
const limits = (value: Army) => armyBudget(value, unitsById, ruleset).resources.map(({ max }) => max);
const freeId = ({ nodes }: Army) => nodes[1]!.id;
const last = ({ nodes }: Army) => nodes[nodes.length - 1]!;

function withCompany(type = infantry) {
  const value = addCompany(army('german', 1000, 'companies'), type);
  const companyId = value.nodes[1]!.id;
  const sections = (current: Army) =>
    companyStructure(current, companyId, type, unitsById).filter((item): item is GroupPosition => item.kind === 'group' && item.rule.id !== 'company-hq');
  return { value, companyId, sections };
}
const missing = (value: Army) => armyProblems(value, catalogue).filter(({ reason }) => reason === 'missing')
  .map(({ position, path }) => [...path.map(({ number }) => number), position.rule.id].join('/'));

describe('armyBudget', () => {
  it('scales the resource limits with the points', () => {
    expect(limits(army('german', 500))).toEqual([83, 139, 11]);
    expect(limits(army('german', 1000))).toEqual([167, 278, 22]);
  });

  it('uses the common rates for factions without their own', () => {
    expect(limits(army('united-states'))).toEqual([153, 306, 22]);
    expect(limits(army('soviet-union'))).toEqual([139, 333, 22]);
  });

  it('marks exceeded points and resources', () => {
    const start = army('german', 60);
    const one = addUnit(start, freeId(start), 'german-tiger-i', catalogue);
    const two = updateNode(one, last(one).id, { label: 'Tigers', quantity: 5 });
    const budget = armyBudget(two, unitsById, ruleset);
    expect(budget.spentPoints).toBe(unitsById.get('german-tiger-i')!.cost * 5);
    expect(budget.pointsExceeded).toBe(true);
    expect(budget.resources.find(({ key }) => key === 'fuel')?.exceeded).toBe(true);
    expect(armyBudget(start, unitsById, ruleset).resources.some(({ exceeded }) => exceeded)).toBe(false);
  });
});

const headquartersOf = ({ nodes }: Army) => nodes.find(({ slotId }) => slotId === 'company-hq')!.id;

describe('companies', () => {
  it('have the HQ ability in their headquarters, and those of infantry can have it in each section', () => {
    for (const { id, classification, rules } of companiesById.values()) {
      const isTank = classification === 'tank';
      const posts = (items: CompanyRule[]) => slotsOf(items).filter(({ command }) => command).map(({ command, min, max, accepts }) => ({ command, min, max, accepts }));
      const hq = { roles: ['command'] };
      expect([id, rules[0]!.id, rules[0]!.min]).toEqual([id, 'company-hq', 1]);
      expect(posts([rules[0]!]), id).toEqual([{ command: 'company', min: 1, max: 1, accepts: isTank ? { types: ['tank'] } : hq }]);
      expect(posts(rules.slice(1)), id).toEqual(isTank ? [] : [{ command: 'section', min: 0, max: 1, accepts: hq }]);
    }
  });

  it('start with their mandatory groups and report every mandatory slot', () => {
    const { value, sections } = withCompany();
    expect(sections(value)).toHaveLength(2);
    expect(missing(value)).toEqual(['1/company-command-stand', '1/rifle-squads', '1/rifle-squads', '2/rifle-squads', '2/rifle-squads']);
  });

  it('start with nested mandatory groups', () => {
    const { value } = withCompany(companiesById.get('german-panzergrenadier-company')!);
    expect(missing(value).filter((slot) => slot.endsWith('/panzergrenadier-squad'))).toHaveLength(4);
  });

  it('check each group on its own', () => {
    const { value, sections } = withCompany();
    const [first] = sections(value);
    let result = value;
    for (let index = 0; index < 5; index += 1) {
      result = fillSlot(result, { parentId: first!.node.id, slotId: 'rifle-squads' }, squad, catalogue);
    }
    expect(result.nodes.filter(({ kind }) => kind === 'unit')).toHaveLength(3);
    expect(missing(result)).toEqual(['1/company-command-stand', '2/rifle-squads', '2/rifle-squads']);
  });

  it('are complete when only optional slots are empty', () => {
    const { value, sections } = withCompany();
    let result = fillSlot(value, { parentId: headquartersOf(value), slotId: 'company-command-stand' }, 'german-kompanietrupp', catalogue);
    for (const { node } of sections(value)) {
      for (let index = 0; index < 2; index += 1) result = fillSlot(result, { parentId: node.id, slotId: 'rifle-squads' }, squad, catalogue);
    }
    expect(armyProblems(result, catalogue)).toEqual([]);
  });

  it('accept a whole American rifle company', () => {
    const type = companiesById.get('united-states-rifle-company')!;
    const value = addCompany(army('united-states', 1000, 'companies'), type);
    const companyId = value.nodes[1]!.id;
    const support = {
      'machine-gun-support': ['light-mg-team', 2], 'mortar-support': ['light-mortar-team', 3], 'anti-tank-team': ['bazooka-team', 2],
      'anti-tank-support': ['57mm-m1', 1], 'artillery-support': ['105mm-m101', 1],
    } as const;
    let result = addGroup(value, companyId, 'rifle-platoons', catalogue);
    const fill = (parentId: string, slotId: string, unit: string, count: number) => {
      for (let index = 0; index < count; index += 1) result = fillSlot(result, { parentId, slotId }, `united-states-${unit}`, catalogue);
    };
    fill(headquartersOf(value), 'company-command-stand', 'company-headquarters', 1);
    for (const [slotId, [unit, count]] of Object.entries(support)) fill(companyId, slotId, unit, count);
    for (const { id } of result.nodes.filter(({ slotId }) => slotId === 'rifle-platoons')) fill(id, 'rifle-squads', 'rifle-squad', 3);
    expect(result.nodes.filter(({ kind }) => kind === 'unit')).toHaveLength(19);
    expect(armyProblems(result, catalogue)).toEqual([]);
  });

  it('get optional groups up to the maximum, with their mandatory slots empty', () => {
    const { value, companyId, sections } = withCompany();
    const third = addGroup(value, companyId, 'rifle-sections', catalogue);
    expect(missing(third).filter((slot) => slot === '3/rifle-squads')).toHaveLength(2);
    expect(sections(value).every(({ removable }) => !removable)).toBe(true);
    expect(sections(third).every(({ removable }) => removable)).toBe(true);
    expect(addGroup(third, companyId, 'rifle-sections', catalogue)).toBe(third);
    expect(addGroup(value, companyId, 'company-hq', catalogue)).toBe(value);
  });

  it('warn about a unit that does not qualify or was not available', () => {
    const { value } = withCompany();
    const reasons = (unitId: string, year?: number) =>
      armyProblems({ ...fillSlot(value, { parentId: headquartersOf(value), slotId: 'company-command-stand' }, unitId, catalogue), year }, catalogue)
        .map(({ reason }) => reason).filter((reason) => reason !== 'missing');
    expect(reasons('german-sniper-01')).toEqual(['role']);
    expect(reasons('german-kompanietrupp')).toEqual([]);
    expect(reasons('german-kompanietrupp', 1900)).toEqual(['year']);
  });

  it('replace the unit of a slot', () => {
    const { value, companyId } = withCompany();
    const slot = { parentId: companyId, slotId: 'company-medic' };
    const one = fillSlot(value, slot, 'german-sanitatsunteroffizier', catalogue);
    const two = fillSlot(one, { ...slot, replacedId: last(one).id }, 'german-sniper-01', catalogue);
    expect(two.nodes).toHaveLength(one.nodes.length);
    expect(last(two)).toMatchObject({ id: last(one).id, unitId: 'german-sniper-01' });
  });

  it('only take units directly when they are free', () => {
    const { value, companyId } = withCompany();
    expect(addUnit(value, companyId, squad, catalogue)).toBe(value);
    const free = addCompany(value);
    const filled = addUnit(free, last(free).id, 'german-sniper-01', catalogue);
    expect(last(filled)).toMatchObject({ unitId: 'german-sniper-01', quantity: 1 });
    expect(armyProblems(filled, catalogue)).toHaveLength(armyProblems(value, catalogue).length);
  });
});

describe('changes', () => {
  it('raises the quantity when the same unit is added again', () => {
    const start = army('german');
    const twice = addUnit(addUnit(start, freeId(start), squad, catalogue), freeId(start), squad, catalogue);
    expect(twice.nodes.slice(2)).toMatchObject([{ unitId: squad, quantity: 2 }]);
  });

  it('turns a free list into one of companies without touching its units', () => {
    const start = army('german');
    expect(addCompany(start, infantry)).toBe(start);
    const filled = addUnit(start, freeId(start), squad, catalogue);
    const changed = toCompanies(filled);
    expect(changed).toEqual({ ...filled, mode: 'companies' });
    expect(addCompany(changed, infantry).nodes.length).toBeGreaterThan(changed.nodes.length);
  });

  it('deletes an element with everything below it, but not the army', () => {
    const { value, companyId } = withCompany();
    expect(deleteNode(value, companyId).nodes).toHaveLength(1);
    expect(deleteNode(value, value.nodes[0]!.id)).toBe(value);
  });

  it('copies an army with new ids and the same structure', () => {
    const { value: original } = withCompany();
    const copy = copyArmy(original, 'Copy');
    const originalIds = new Set(original.nodes.map(({ id }) => id));
    expect(copy.nodes.some(({ id }) => originalIds.has(id))).toBe(false);
    expect(copy.nodes[2]?.parentId).toBe(copy.nodes[1]?.id);
    expect([copy.name, copy.nodes[0]?.label]).toEqual(['Copy', 'Copy']);
  });

  it('changes name, points and year together', () => {
    const changed = changeSettings(army('german'), { name: 'New', pointBudget: 750.5, year: 1941 });
    expect(changed).toMatchObject({ name: 'New', pointBudget: 750, year: 1941, nodes: [{ label: 'New' }, {}] });
  });
});
