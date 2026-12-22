/**
 * Limits, company checks and changes of an army.
 */
import { describe, expect, it } from 'vitest';
import { companiesById, ruleset, unitsById } from '../../../src/data/catalogue';
import { armyBudget } from '../../../src/domain/army/budget';
import { checkCompany, companySlots } from '../../../src/domain/army/company';
import {
  addFormation, addUnit, changeSettings, copyArmy, createArmy, deleteNode, updateNode,
} from '../../../src/domain/army/edit';
import type { Army } from '../../../src/domain/army/types';
import type { FactionId } from '../../../src/domain/types';

const catalogue = { units: unitsById, companies: companiesById };
const infantryCompany = 'german-infantry-company';
const squad = 'german-panzergrenadier-squad';
const army = (faction: FactionId, pointBudget = 1000) => createArmy(faction, { name: 'Force', pointBudget });
const limits = (value: Army) => armyBudget(value, unitsById, ruleset).resources.map(({ max }) => max);
const rootId = ({ nodes }: Army) => nodes[0]!.id;
const last = ({ nodes }: Army) => nodes[nodes.length - 1]!;

function withCompany(companyTypeId?: string) {
  const start = army('german');
  const value = addFormation(start, rootId(start), { kind: 'company', label: 'Company', companyTypeId });
  return { value, companyId: last(value).id };
}
const statuses = (value: Army, companyId: string, typeId = infantryCompany) =>
  Object.fromEntries(checkCompany(value, companyId, companiesById.get(typeId)!).map(({ id, count, status }) => [id, [count, status]]));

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
    const one = addUnit(start, rootId(start), 'german-tiger-i', catalogue);
    const two = updateNode(one, last(one).id, { label: 'Tigers', quantity: 5 }, catalogue);
    const budget = armyBudget(two, unitsById, ruleset);
    expect(budget.spentPoints).toBe(unitsById.get('german-tiger-i')!.cost * 5);
    expect(budget.pointsExceeded).toBe(true);
    expect(budget.resources.find(({ key }) => key === 'fuel')?.exceeded).toBe(true);
    expect(armyBudget(start, unitsById, ruleset).resources.some(({ exceeded }) => exceeded)).toBe(false);
  });
});

describe('checkCompany', () => {
  it('shows a mandatory slot without units as missing', () => {
    const { value, companyId } = withCompany(infantryCompany);
    expect(statuses(value, companyId)).toMatchObject({ 'company-hq': [0, 'missing'], 'machine-gun-support': [0, 'ok'] });
  });

  it('fills the slots that are below their minimum first and reports the ones above the maximum', () => {
    const { value, companyId } = withCompany(infantryCompany);
    let result = value;
    for (let index = 0; index < 4; index += 1) result = addUnit(result, companyId, squad, catalogue);
    expect(statuses(result, companyId)).toMatchObject({
      'company-hq': [1, 'ok'], 'rifle-sections': [1, 'ok'], 'rifle-squads': [2, 'ok'],
    });
    const hq = result.nodes.find(({ slotId }) => slotId === 'company-hq')!;
    result = updateNode(result, hq.id, { label: hq.label, quantity: 2, slotId: hq.slotId }, catalogue);
    expect(statuses(result, companyId)['company-hq']).toEqual([2, 'exceeded']);
  });

  it('multiplies the limits of a slot by those of its groups', () => {
    const slots = companySlots(companiesById.get('german-panzergrenadier-company')!.rules);
    expect(slots.find(({ id }) => id === 'section-command-stand')).toMatchObject({ min: 2, max: 3 });
    expect(slots.find(({ id }) => id === 'panzergrenadier-squad')).toMatchObject({ min: 4, max: 9 });
    expect(slots.find(({ id }) => id === 'squad-transport')).toMatchObject({ min: 0, max: 9 });
  });

  it('gives no slot in a company without a type, and places the units when it gets one', () => {
    const { value, companyId } = withCompany();
    const one = addUnit(addUnit(value, companyId, squad, catalogue), companyId, 'german-tiger-i', catalogue);
    expect(one.nodes.map(({ slotId }) => slotId)).toEqual([undefined, undefined, undefined, undefined]);
    const typed = updateNode(one, companyId, { label: 'Company', companyTypeId: infantryCompany }, catalogue);
    expect(typed.nodes.map(({ slotId }) => slotId)).toEqual([undefined, undefined, 'company-hq', undefined]);
    expect(one.nodes[2]?.slotId).toBeUndefined();
  });
});

describe('changes', () => {
  it('raises the quantity when the same unit is added again', () => {
    const start = army('german');
    const twice = addUnit(addUnit(start, rootId(start), squad, catalogue), rootId(start), squad, catalogue);
    expect(twice.nodes.slice(1)).toMatchObject([{ unitId: squad, quantity: 2 }]);
  });

  it('never puts anything below a unit', () => {
    const start = army('german');
    const value = addUnit(start, rootId(start), squad, catalogue);
    expect(addUnit(value, last(value).id, squad, catalogue)).toBe(value);
    expect(addFormation(value, last(value).id, { kind: 'section', label: 'S' })).toBe(value);
  });

  it('deletes an element with everything below it, but not the army', () => {
    const { value, companyId } = withCompany();
    const full = addUnit(value, companyId, squad, catalogue);
    expect(deleteNode(full, companyId).nodes).toHaveLength(1);
    expect(deleteNode(full, rootId(full))).toBe(full);
  });

  it('copies an army with new ids and the same structure', () => {
    const { value, companyId } = withCompany();
    const original = addUnit(value, companyId, squad, catalogue);
    const copy = copyArmy(original, 'Copy');
    const originalIds = new Set(original.nodes.map(({ id }) => id));
    expect(copy.nodes.some(({ id }) => originalIds.has(id))).toBe(false);
    expect(copy.nodes[2]?.parentId).toBe(copy.nodes[1]?.id);
    expect([copy.name, copy.nodes[0]?.label]).toEqual(['Copy', 'Copy']);
  });

  it('changes name, points and year together', () => {
    const changed = changeSettings(army('german'), { name: 'New', pointBudget: 750.5, year: 1941 });
    expect(changed).toMatchObject({ name: 'New', pointBudget: 750, year: 1941, nodes: [{ label: 'New' }] });
  });
});
