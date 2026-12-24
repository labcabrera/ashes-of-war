/**
 * How easy a unit is to hit: heavier vehicles and towed weapons are larger targets.
 */
import type { Ruleset } from '../schema/ruleset.ts';
import type { UnitEntry } from '../schema/unit.ts';

export function toHitValue(entry: UnitEntry, ruleset: Ruleset): number {
  const { infantry, aircraft, towedBands, heavierTowed, vehicleBands, heavierVehicles } = ruleset.toHit;
  if (entry.type === 'infantry') return infantry;
  if (entry.type === 'aircraft') return aircraft;
  const tons = entry.historical?.combatWeightTons ?? 0;
  const [bands, heavier] = entry.type.startsWith('towed-') ? [towedBands, heavierTowed] : [vehicleBands, heavierVehicles];
  return bands.find((band) => tons <= band.maxTons)?.value ?? heavier;
}
