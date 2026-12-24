/**
 * Targets that a player gives to the weapons of a unit before shooting. They are not part of the battle: nothing happens until
 * the weapons are fired.
 */
import type { Weapon, WeaponProfile } from '../types.ts';
import { crewProblem, partOf } from './crew.ts';
import { isPlaced, type Placed } from './field.ts';
import { bestMode, fireModes, firingProblem, groundProfiles, shotsOf, weaponsOf, type Shot } from './fire.ts';
import { follows } from './orders.ts';
import { isRefusal, type Battle, type BattleRules, type Order, type Refusal } from './types.ts';

/** What a player has chosen for a weapon. Its way of shooting is chosen when it is fired. */
export interface Aimed {
  target?: string;
}
/** By the position of each weapon in its unit. */
export type Aims = Readonly<Record<number, Aimed>>;

export interface WeaponAim {
  index: number;
  name: string;
  count: number;
  profiles: WeaponProfile[];
  /** The first way of shooting that can be used at the target. */
  profile: WeaponProfile;
  target?: Placed;
  /** The shot at its target, or why it is not possible. */
  shot?: Shot | Refusal;
  /** Chance to hit with the best way of shooting. */
  chance?: number;
  /** It fires with the main gun without a penalty. */
  isFree: boolean;
  /** Why the weapon cannot shoot at anything. */
  problem?: Refusal;
}

/**
 * Whether the targets make a vehicle fire everything, with its penalty: its main gun and a weapon that shares its crew have one.
 * @param added a weapon that is about to get a target
 */
export function isFullWith(battle: Battle, rules: BattleRules, unit: Placed, aims: Aims, added?: number): boolean {
  return unit.fire === 'full' || (unit.fired.length === 0 && needsFull(battle, rules, unit, aims, added));
}

/** Whether both the main gun and a weapon that shares its crew have a target. */
function needsFull(battle: Battle, rules: BattleRules, unit: Placed, aims: Aims, added?: number): boolean {
  const parts = weaponsOf(unit, rules).flatMap((_, index) => {
    const target = battle.units.filter(isPlaced).find(({ id, side }) => id === aims[index]?.target && side !== unit.side);
    const isAimed = index === added || (target && fireModes(battle, rules, unit, { weapon: index, target }).some(({ shot }) => !isRefusal(shot)));
    return isAimed ? [partOf(unit, rules, index)] : [];
  });
  return parts.includes('main') && parts.includes('crew');
}

/** Weapons of a unit that shoot at the ground, with their targets. Those that have been destroyed are left out. */
export function aimsOf(battle: Battle, rules: BattleRules, unit: Placed, aims: Aims): WeaponAim[] {
  const isFull = isFullWith(battle, rules, unit, aims);
  // Another weapon has already fired, so the main gun goes alone.
  const isTooLate = !isFull && needsFull(battle, rules, unit, aims);
  return weaponsOf(unit, rules).flatMap(({ id, count }, index) => {
    const weapon: Weapon | undefined = rules.weapons.get(id);
    const profiles = groundProfiles(weapon);
    const chosen = aims[index];
    const [first] = profiles;
    if (!weapon || !first) return [];
    const target = battle.units.filter(isPlaced).find((other) => other.id === chosen?.target && other.side !== unit.side);
    const problem = firingProblem(battle, unit)
      ?? (unit.fired.includes(index) ? { reason: 'fired' as const }
        : (unit.jammed[index] ?? 0) >= battle.playerTurn ? { reason: 'jammed' as const }
          : crewProblem(unit, rules, index) ?? (profiles.every((option) => shotsOf(unit, rules, index, option) === 0) ? { reason: 'ammunition' as const } : undefined));
    const modes = target && !problem ? fireModes(battle, rules, unit, { weapon: index, target, isFull }) : [];
    if (target && !problem && isTooLate && partOf(unit, rules, index) === 'crew') modes.splice(0, modes.length, ...modes.map((mode) => ({ ...mode, shot: { reason: 'crew' as const } })));
    const mode = modes.find(({ shot }) => !isRefusal(shot)) ?? modes[0];
    const best = bestMode(modes)?.shot;
    return [{
      index, name: weapon.name, count, profiles, profile: mode?.profile ?? first, target: problem ? undefined : target, shot: mode?.shot,
      chance: best && !isRefusal(best) ? best.chance : undefined, isFree: partOf(unit, rules, index) === 'free', problem,
    }];
  });
}

/** Gives a target to a weapon, if it can shoot at it in some way. */
export function aimAt(battle: Battle, rules: BattleRules, unit: Placed, aims: Aims, index: number, target: Placed): Aims | Refusal {
  const modes = fireModes(battle, rules, unit, { weapon: index, target });
  if (modes.some(({ shot }) => !isRefusal(shot))) return { ...aims, [index]: { target: target.id } };
  const [first] = modes;
  return first && isRefusal(first.shot) ? first.shot : { reason: 'profile' };
}

/** The order for the first weapon with a target that has not been fired. */
export function nextShot(battle: Battle, rules: BattleRules, unitId: string, aims: Aims): Order | undefined {
  const unit = battle.units.find(({ id }) => id === unitId);
  if (!unit || !isPlaced(unit) || battle.reaction || battle.phase !== 'combat') return undefined;
  const ready = aimsOf(battle, rules, unit, aims).find(({ shot }) => shot && !isRefusal(shot));
  return ready && {
    type: 'shoot', unit: unitId, weapon: ready.index, profile: ready.profile.id, target: ready.target!.id,
    ...(isFullWith(battle, rules, unit, aims) && { isFull: true }),
  };
}

/** Fires, in order, the weapons with a target. It stops when the enemy on watch has to decide or the battle ends. */
export function fireAll(battle: Battle, rules: BattleRules, unitId: string, aims: Aims): Battle {
  let current = battle;
  for (let order = nextShot(current, rules, unitId, aims); order; order = nextShot(current, rules, unitId, aims)) {
    const next = follows(current, order, rules);
    if (isRefusal(next)) break;
    current = next;
  }
  return current;
}
