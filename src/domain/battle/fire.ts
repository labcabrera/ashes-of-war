/**
 * Direct fire: what a unit can shoot, its chance to hit and what a hit does.
 */
import { penetrationAt } from '../ruleset/penetration.ts';
import type { Point } from '../map/types.ts';
import type { UnitWeapon, Weapon, WeaponProfile } from '../types.ts';
import { chanceOf, openRoll, sum, type Dice } from './dice.ts';
import {
  bearing, coverOf, distanceBetween, impactOn, isGun, isInfantry, isPlaced, isRaised, profileOf, sightBlocker, turnBetween, type Placed,
} from './field.ts';
import { MAX_DISORDER, type Battle, type BattleEvent, type BattleRules, type BattleUnit, type Modifier, type Refusal } from './types.ts';

const numberIn = (profile: WeaponProfile, prefix: string): number | undefined => {
  const found = profile.characteristics?.find((name) => name.startsWith(prefix));
  return found === undefined ? undefined : Number.parseInt(found.slice(prefix.length), 10);
};

/** Shots of each weapon in the battle. */
const ammunitionOf = (profile: WeaponProfile): number =>
  numberIn(profile, 'limited-ammunition-') ?? (profile.characteristics?.includes('one-shot') ? 1 : Infinity);

/** Range modifier such as "24/6/-1": free distance, step and modifier of each step. */
function distanceModifier({ rangeModifier }: WeaponProfile, distance: number): number {
  const [free, step, modifier] = rangeModifier.split('/').map(Number) as [number, number, number];
  return Math.ceil(Math.max(0, distance - free) / step) * modifier;
}

export const isMachineGun = ({ profiles }: Weapon, { values }: BattleRules) =>
  profiles.some(({ shots, rangeModifier, penetration }) =>
    !penetration && shots >= values.machineGun.shots && Number.parseInt(rangeModifier, 10) >= values.machineGun.range);

/** High explosive, unlike armour-piercing ammunition, suppresses. */
const isExplosive = ({ penetration, suppressionModifier }: WeaponProfile) => penetration !== undefined && suppressionModifier !== undefined;

export const fullHitPoints = (unit: BattleUnit, rules: BattleRules): number => {
  const profile = profileOf(unit, rules);
  return profile.hitPoints * (profile.type === 'infantry' ? profile.baseCount : 1);
};

export const weaponsOf = (unit: BattleUnit, rules: BattleRules): UnitWeapon[] => profileOf(unit, rules).weapons ?? [];

const isWeakened = (unit: BattleUnit, rules: BattleRules) => isInfantry(unit, rules) && unit.hitPoints * 2 <= fullHitPoints(unit, rules);

/** Shots left for a profile, counting how many of the weapon are still in use. */
export function shotsOf(unit: BattleUnit, rules: BattleRules, index: number, profile: WeaponProfile): number {
  const { id, count } = weaponsOf(unit, rules)[index]!;
  const inUse = isWeakened(unit, rules) && !isMachineGun(rules.weapons.get(id)!, rules) ? Math.ceil(count / 2) : count;
  const left = ammunitionOf(profile) * count - (unit.used[`${index}:${profile.id}`] ?? 0);
  return Math.max(0, Math.min(profile.shots * inUse, left));
}

/** Guns and weapons in the hull only point forward. So do coaxial ones without a turret to turn them. */
function isFixed(unit: BattleUnit, rules: BattleRules, { type }: UnitWeapon): boolean {
  if (isInfantry(unit, rules)) return false;
  return isGun(unit, rules) || type === 'hull' || (type === 'coaxial' && !weaponsOf(unit, rules).some((weapon) => weapon.type === 'turret'));
}

/** Why a unit cannot shoot at all in this phase. */
export function firingProblem(battle: Battle, unit: BattleUnit, isWatch = false): Refusal | undefined {
  if (!isPlaced(unit)) return { reason: 'unit' };
  if (unit.shaken) return { reason: 'shaken' };
  if (unit.disorder >= MAX_DISORDER) return { reason: 'disordered' };
  if (isWatch) return unit.watching ? undefined : { reason: 'notWatching' };
  if (battle.phase !== 'combat') return { reason: 'phase' };
  if (unit.action) return { reason: 'acted' };
  return unit.pace === 'dash' ? { reason: 'dashed' } : undefined;
}

export interface Shot {
  distance: number;
  modifiers: Modifier[];
  /** Total that the dice need. */
  need: number;
  shots: number;
  /** Chance of each shot. */
  chance: number;
}

export interface Aim {
  weapon: number;
  profile: string;
  target: Placed;
  /** Where the target is shot. A unit on watch can choose a place of its path. */
  at?: Point;
  isWatch?: boolean;
}

/** What a shot would be like, or why it is not possible. */
export function planShot(battle: Battle, rules: BattleRules, unit: Placed, { weapon: index, profile: profileId, target, at = target.at, isWatch }: Aim): Shot | Refusal {
  const { values } = rules;
  const problem = firingProblem(battle, unit, isWatch);
  if (problem) return problem;
  const carried = weaponsOf(unit, rules)[index];
  const weapon = carried && rules.weapons.get(carried.id);
  const profile = weapon?.profiles.find(({ id }) => id === profileId);
  if (!carried || !profile || profile.characteristics?.includes('anti-aircraft')) return { reason: 'profile' };
  if (!isWatch && unit.fired.includes(index)) return { reason: 'fired' };
  if ((unit.jammed[index] ?? 0) >= battle.playerTurn) return { reason: 'jammed' };
  const shots = shotsOf(unit, rules, index, profile);
  if (shots === 0) return { reason: 'ammunition' };
  if (!profile.penetration && profileOf(target, rules).armor) return { reason: 'harmless' };
  if (isFixed(unit, rules, carried) && turnBetween(bearing(unit.at, at), unit.angle) > values.frontArc / 2) return { reason: 'arc' };
  const blocker = sightBlocker(battle, rules, unit.at, at);
  if (blocker) return { reason: 'sight', by: blocker };

  const distance = distanceBetween(unit.at, at);
  const aims = !isWatch && unit.aimTurn === battle.playerTurn && !unit.pace && !target.pace;
  const modifiers = (
    [
      ['ballistic', profile.ballistic],
      ['distance', distanceModifier(profile, distance)],
      ['cover', values.cover[coverOf(battle, rules, target, unit.at, at)]],
      ['pace', !isWatch && unit.pace && unit.pace !== 'dash' ? values.pace[unit.pace] : 0],
      ['disorder', values.disorder[unit.disorder] ?? 0],
      ['exposed', isInfantry(target, rules) && target.pace === 'dash' ? values.exposed : 0],
      ['raised', isRaised(battle, unit.at) && !isRaised(battle, at) ? values.raised : 0],
      ['aim', aims ? values.aim : 0],
      ['watch', isWatch ? values.watch : 0],
    ] as Array<[Modifier['key'], number]>
  ).flatMap(([key, value]) => (value === 0 ? [] : [{ key, value }]));
  const need = profileOf(target, rules).toHit - sum(modifiers.map(({ value }) => value));
  return { distance, modifiers, need, shots, chance: chanceOf(need) };
}

/** Checks of infantry, or of the crew of a gun, for each hit. */
function suppress(target: BattleUnit, hits: number, suppression: number, rules: BattleRules, dice: Dice): BattleEvent {
  const need = profileOf(target, rules).resilience;
  const before = { disorder: target.disorder, casualties: target.casualties };
  const rolls: number[] = [];
  for (let hit = 0; hit < hits && !isOut(target, rules); hit += 1) {
    const roll = dice.roll();
    rolls.push(roll);
    if (roll + suppression >= need) continue;
    if (roll === 1 || target.disorder >= MAX_DISORDER) {
      target.casualties += 1;
      if (isInfantry(target, rules)) target.hitPoints -= 1;
      target.bloodied = true;
    }
    target.disorder = Math.min(MAX_DISORDER, target.disorder + 1);
  }
  return {
    type: 'check', target: target.id, rolls, suppression, need,
    disorder: target.disorder - before.disorder, casualties: target.casualties - before.casualties,
  };
}

export function isOut(unit: BattleUnit, rules: BattleRules): boolean {
  const profile = profileOf(unit, rules);
  const threshold = 'casualtiesThreshold' in profile && isGun(unit, rules) ? profile.casualtiesThreshold : undefined;
  return unit.hitPoints <= 0 || (threshold !== undefined && unit.casualties >= threshold);
}

/** Side that a heavy shot reaches, with its armour and what the penetration would be without the margin of the hit. */
export function impactFor(target: Placed, from: Point, profile: WeaponProfile, rules: BattleRules, at: Point = target.at) {
  const { facing, angle } = impactOn(target, from, rules, at);
  const armour = profileOf(target, rules).armor?.[facing].value ?? 0;
  const { penetration } = profile;
  const base = !penetration ? 0 : penetration.calculated ? penetrationAt(penetration, distanceBetween(from, at)) : penetration.base;
  const reduction = armour === 0 ? 0 : rules.values.angles.find(({ upTo }) => angle <= upTo)?.modifier ?? 0;
  return { facing, penetration: base, angle: reduction, armour };
}

function strikeArmour(target: Placed, from: Point, at: Point, profile: WeaponProfile, margin: number, rules: BattleRules, dice: Dice): BattleEvent {
  const { values } = rules;
  const impact = impactFor(target, from, profile, rules, at);
  const event = { type: 'armour', target: target.id, ...impact, margin } as const;
  const excess = impact.penetration + impact.angle + margin - impact.armour;
  const { resilience } = profileOf(target, rules);
  if (excess <= 0) {
    const roll = dice.roll();
    if (roll < resilience) target.disorder = Math.min(MAX_DISORDER, target.disorder + 1);
    return { ...event, check: { roll, need: resilience } };
  }
  const roll = dice.roll();
  const total = roll + (profile.damage ?? 0) + excess;
  const { superficialMax, normalMax, criticalBonus } = values.damage;
  const lost = total <= superficialMax ? 1 : dice.roll() + (total <= normalMax ? 0 : criticalBonus);
  target.hitPoints = Math.max(0, target.hitPoints - lost);
  target.disorder = Math.min(MAX_DISORDER, target.disorder + 1);
  target.bloodied = true;
  return { ...event, damage: { roll, total, lost } };
}

/** Makes a shot already checked with `planShot`. Changes both units, which must be copies. */
export function resolveShot(battle: Battle, rules: BattleRules, unit: Placed, aim: Aim, shot: Shot, dice: Dice): BattleEvent[] {
  const { target, weapon: index, at = target.at } = aim;
  const carried = weaponsOf(unit, rules)[index]!;
  const weapon = rules.weapons.get(carried.id)!;
  const profile = weapon.profiles.find(({ id }) => id === aim.profile)!;

  const rolls: number[][] = [];
  const again = numberIn(profile, 'sustained-fire-');
  for (let left = shot.shots, isFirst = true; left > 0; left -= 1, isFirst = false) {
    const dices = openRoll(dice);
    if (isFirst && again !== undefined && dices[0]! >= again) left += 1;
    rolls.push(dices);
  }
  const totals = rolls.filter(([first]) => first !== 1).map(sum).filter((total) => total >= shot.need);
  const key = `${index}:${profile.id}`;
  unit.fired = [...unit.fired, index];
  if (ammunitionOf(profile) !== Infinity) unit.used = { ...unit.used, [key]: (unit.used[key] ?? 0) + shot.shots };

  const events: BattleEvent[] = [{
    type: 'shot', unit: unit.id, target: target.id, weapon: weapon.id, profile: profile.id,
    distance: shot.distance, modifiers: shot.modifiers, toHit: profileOf(target, rules).toHit, rolls, hits: totals.length,
  }];

  const reliability = isMachineGun(weapon, rules) ? numberIn(profile, 'reliability-') : undefined;
  if (reliability !== undefined) {
    const failures = rolls.filter(([first]) => first === 1 && dice.roll() < reliability).length;
    if (failures >= rules.values.jamFailures) {
      // Until the end of its next turn: the one after the enemy's, or the next one if it was on watch.
      unit.jammed = { ...unit.jammed, [index]: battle.playerTurn + (aim.isWatch ? 1 : 2) };
      events.push({ type: 'jam', unit: unit.id, weapon: weapon.id });
    }
  }
  if (totals.length === 0) return events;

  if (isInfantry(target, rules) || (isGun(target, rules) && (!profile.penetration || isExplosive(profile)))) {
    const perHit = isExplosive(profile) ? Math.max(1, Math.ceil((numberIn(profile, 'area-') ?? 0) / 2)) : 1;
    events.push(suppress(target, totals.length * perHit, profile.suppressionModifier ?? 0, rules, dice));
  } else if (!profile.penetration) {
    const lost = Math.min(target.hitPoints, totals.length);
    target.hitPoints -= lost;
    target.bloodied = true;
    events.push({ type: 'light', target: target.id, lost });
  } else {
    for (const total of totals) {
      if (isOut(target, rules)) break;
      events.push(strikeArmour(target, unit.at, at, profile, Math.min(rules.values.maxMargin, total - shot.need), rules, dice));
    }
  }
  return events;
}

export const canShootSomething = (battle: Battle, rules: BattleRules, unit: BattleUnit): boolean =>
  isPlaced(unit) && !firingProblem(battle, unit)
    && battle.units.some((target) => target.side !== unit.side && isPlaced(target)
      && weaponsOf(unit, rules).some(({ id }, weapon) => rules.weapons.get(id)?.profiles.some((profile) =>
        !('reason' in planShot(battle, rules, unit, { weapon, profile: profile.id, target })))));

const WITH_EFFECT = ['sustained-fire-', 'limited-ammunition-', 'one-shot', 'area-', 'heat'];

/** Special rules of a profile that do nothing in a battle yet. */
export const ignoredRules = (weapon: Weapon, profile: WeaponProfile, rules: BattleRules): string[] =>
  (profile.characteristics ?? []).filter((name) =>
    !WITH_EFFECT.some((known) => name.startsWith(known)) && !(name.startsWith('reliability-') && isMachineGun(weapon, rules)));
