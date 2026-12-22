/**
 * Points and resources of an army against its limits.
 */
import type { Ruleset } from '../schema/ruleset.ts';
import { RESOURCE_KEYS } from '../schema/values.ts';
import type { Unit } from '../types.ts';
import type { Army, ArmyBudget } from './types.ts';

export const DEFAULT_POINT_BUDGET = 1000;

export function armyBudget(army: Army, unitsById: ReadonlyMap<string, Unit>, ruleset: Ruleset): ArmyBudget {
  const totalPoints = army.pointBudget ?? DEFAULT_POINT_BUDGET;
  const rates = (army.faction && ruleset.resources.factions[army.faction]) || ruleset.resources.common;

  const groups = army.nodes.flatMap(({ unitId, quantity = 1 }) => {
    const unit = unitId ? unitsById.get(unitId) : undefined;
    return unit ? [{ unit, quantity }] : [];
  });
  const total = (valueOf: (unit: Unit) => number) =>
    groups.reduce((sum, { unit, quantity }) => sum + valueOf(unit) * quantity, 0);

  const spentPoints = total((unit) => unit.cost);
  return {
    totalPoints,
    spentPoints,
    pointsExceeded: spentPoints > totalPoints,
    resources: RESOURCE_KEYS.map((key) => {
      const spent = total((unit) => unit.resourceCosts?.[key] ?? 0);
      const max = Math.round((rates[key] * totalPoints) / 100);
      return { key, spent, max, exceeded: spent > max };
    }),
  };
}
