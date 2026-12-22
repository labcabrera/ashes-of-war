/**
 * Armour points from plate thickness and slope.
 */
import type { Ruleset } from '../schema/ruleset.ts';

/** Thickness a horizontal shot has to go through, or its inverse for a measured penetration. */
export function verticalEquivalent(millimetres: number, inclinationDeg: number): number {
  return millimetres / Math.cos((inclinationDeg * Math.PI) / 180);
}

export function armourValue(plate: { thicknessMM: number; inclinationDeg: number }, ruleset: Ruleset): number {
  return Math.round(verticalEquivalent(plate.thicknessMM, plate.inclinationDeg) / ruleset.armour.mmPerPoint);
}
