/**
 * How easy a unit is to hit: heavier vehicles are larger targets.
 */
import type { Ruleset } from '../schema/ruleset.ts';
import type { UnitEntry } from '../schema/unit.ts';

export function toHitValue(entry: UnitEntry, ruleset: Ruleset): number {
  const { infantry, towed, aircraft, vehicleBands, heavierVehicles } = ruleset.toHit;
  if (entry.type === 'infantry') return infantry;
  if (entry.type === 'aircraft') return aircraft;
  if (entry.type.startsWith('towed-')) return towed;
  const tons = entry.historical?.combatWeightTons ?? 0;
  return vehicleBands.find((band) => tons <= band.maxTons)?.value ?? heavierVehicles;
}
