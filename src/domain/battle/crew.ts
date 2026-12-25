/**
 * What the crew of a vehicle can fire in the same turn: its main gun, its machine guns, or everything with a penalty.
 */
import type { UnitWeapon } from '../types.ts';
import { isGun, isInfantry, turnBetween } from './field.ts';
import { isMachineGun, weaponsOf } from './fire.ts';
import type { BattleRules, BattleUnit, Refusal } from './types.ts';

/** `free` weapons have their own gunner, and `crew` ones share it with the main gun. */
export type WeaponPart = 'main' | 'free' | 'crew';

/** Directions that a weapon can fire at: degrees around the one in its middle. */
export interface Arc { angle: number; span: number }

/** Degrees between the targets of a weapon in the rear of the turret and of those in its front. */
const BEHIND = 135;

const isMain = ({ id, type }: UnitWeapon, rules: BattleRules) => type !== 'normal' && !isMachineGun(rules.weapons.get(id)!, rules);

/** The part of a weapon in what its vehicle fires. Undefined when nothing limits it: without a main gun, and in other units. */
export function partOf(unit: BattleUnit, rules: BattleRules, index: number): WeaponPart | undefined {
  const weapons = weaponsOf(unit, rules);
  const weapon = weapons[index];
  if (!weapon || isInfantry(unit, rules) || isGun(unit, rules) || !weapons.some((other) => isMain(other, rules))) return undefined;
  return isMain(weapon, rules) ? 'main' : weapon.keywords?.includes('own-gunner') ? 'free' : 'crew';
}

/** Whether a shot has the penalty of firing everything. It lasts the whole turn. */
export const isFullFire = (unit: BattleUnit, rules: BattleRules, index: number, isDeclared = false): boolean =>
  (isDeclared || unit.fire === 'full') && partOf(unit, rules, index) !== undefined;

/** Why the crew cannot fire a weapon after what it has already fired in the turn. */
export function crewProblem(unit: BattleUnit, rules: BattleRules, index: number, isDeclared = false): Refusal | undefined {
  const part = partOf(unit, rules, index);
  if (part === undefined || unit.fire === 'full') return undefined;
  // Everything has to be declared before the first shot.
  if (isDeclared) return unit.fired.length > 0 ? { reason: 'crew' } : undefined;
  return (part === 'main' && unit.fire === 'crew') || (part === 'crew' && unit.fire === 'main') ? { reason: 'crew' } : undefined;
}

/** Whether a weapon points to the rear of the turret or to its front. Undefined when it does not turn with it. */
function turretEnd(unit: BattleUnit, rules: BattleRules, index: number): 'rear' | 'front' | undefined {
  const { type, keywords = [] } = weaponsOf(unit, rules)[index]!;
  if (keywords.includes('rear-turret')) return 'rear';
  return (type === 'turret' || type === 'coaxial') && !keywords.includes('own-gunner') ? 'front' : undefined;
}

/** Where a weapon can still fire when one of the other end of the turret has: the opposite side. Undefined without that limit. */
export function turretLimit(unit: BattleUnit, rules: BattleRules, index: number): Arc | undefined {
  const end = turretEnd(unit, rules, index);
  if (!unit.turret || !end || end === unit.turret.end) return undefined;
  return { angle: (unit.turret.angle + 180) % 360, span: 360 - 2 * BEHIND };
}

/** A weapon in the rear of the turret and one in its front cannot fire to the same side. */
export function turretProblem(unit: BattleUnit, rules: BattleRules, index: number, direction: number): Refusal | undefined {
  const limit = turretLimit(unit, rules, index);
  return limit && turnBetween(direction, limit.angle) > limit.span / 2 ? { reason: 'turret' } : undefined;
}

/** Writes in a unit, which must be a copy, what it has just fired. */
export function noteFire(unit: BattleUnit, rules: BattleRules, index: number, direction: number, isDeclared = false) {
  const part = partOf(unit, rules, index);
  if (part === undefined) return;
  if (isFullFire(unit, rules, index, isDeclared)) unit.fire = 'full';
  else if (part !== 'free') unit.fire = part;
  const end = turretEnd(unit, rules, index);
  if (end) unit.turret ??= { end, angle: direction };
}
