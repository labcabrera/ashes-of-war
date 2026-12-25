/**
 * Where the weapons of a unit can fire, by its facing and by what its turret has already fired. Sight and distance are apart.
 */
import { turretLimit, type Arc } from './crew.ts';
import { groundProfiles, isFixed, isMachineGun, weaponsOf } from './fire.ts';
import type { BattleRules, BattleUnit } from './types.ts';

export interface WeaponArc extends Arc {
  /** Places of its weapons in the list of the unit. */
  weapons: number[];
  /** Without it, there are only machine guns. */
  hasGun: boolean;
}

/** One for each different arc, from the widest one. A span of 360 is every direction. */
export function arcsOf(unit: BattleUnit, rules: BattleRules): WeaponArc[] {
  const arcs: WeaponArc[] = [];
  weaponsOf(unit, rules).forEach((carried, index) => {
    const weapon = rules.weapons.get(carried.id);
    // Those that only fire at aircraft do nothing here.
    if (!weapon || groundProfiles(weapon).length === 0) return;
    const { angle, span } = isFixed(unit, rules, carried) ? { angle: unit.angle, span: rules.values.frontArc } : turretLimit(unit, rules, index) ?? { angle: unit.angle, span: 360 };
    const hasGun = !isMachineGun(weapon, rules);
    const same = arcs.find((arc) => arc.span === span && (span === 360 || arc.angle === angle));
    if (same) {
      same.weapons.push(index);
      same.hasGun ||= hasGun;
    } else arcs.push({ angle, span, weapons: [index], hasGun });
  });
  return arcs.sort((a, b) => b.span - a.span);
}
