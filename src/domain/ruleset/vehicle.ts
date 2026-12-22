/**
 * Hit points and cost of vehicles.
 */
import type { Ruleset } from '../schema/ruleset.ts';

export function vehicleHitPoints(combatWeightTons: number, ruleset: Ruleset): number {
  const { base, tonsPerPoint, max } = ruleset.hitPoints;
  return Math.min(max, base + Math.floor(combatWeightTons / tonsPerPoint));
}

export interface CostFactors {
  frontArmour: number;
  sideArmour: number;
  /** Highest base penetration among its weapons, ignoring scarce ammunition. */
  penetration: number;
  /** Cross-country movement at cruise speed. */
  movement: number;
  hitPoints: number;
}

export function vehicleCost(factors: CostFactors, ruleset: Ruleset): number {
  const { base, ...weights } = ruleset.cost;
  const total = (Object.keys(weights) as Array<keyof CostFactors>).reduce(
    (sum, factor) => sum + factors[factor] * weights[factor],
    base,
  );
  return Math.max(1, Math.round(total));
}
