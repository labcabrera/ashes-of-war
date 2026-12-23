/**
 * Damage bonus of a firing profile, from the calibre of its weapon.
 */
import type { Ruleset } from '../schema/ruleset.ts';

/** Characteristic of the profiles with a shaped charge. Some weapons only say so in the id of the profile. */
const SHAPED_CHARGE = 'heat';

interface Ammunition {
  id: string;
  characteristics?: string[];
}

export function damageBonus({ id, characteristics }: Ammunition, caliberMM: number | undefined, { damage }: Ruleset): number | undefined {
  if (id === SHAPED_CHARGE || characteristics?.includes(SHAPED_CHARGE)) return damage.shapedCharge;
  if (caliberMM === undefined) return undefined;
  return damage.calibreBands.find(({ maxMM }) => caliberMM <= maxMM)?.value ?? damage.largerCalibres;
}
