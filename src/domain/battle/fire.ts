/**
 * Direct fire: what a unit can shoot, its chance to hit and what a hit does.
 */
import { penetrationAt } from '../ruleset/penetration.ts';
import { COVERS, type Point } from '../map/types.ts';
import type { UnitWeapon, Weapon, WeaponProfile } from '../types.ts';
import { chanceOf, MAX_ROLL, openTotal, sum, worthOf, type DieRequest, type Dice, type RollKind, type RollPart } from './dice.ts';
import { crewProblem, isFullFire, noteFire, turretProblem } from './crew.ts';
import {
  bearing, coverOf, distanceBetween, impactOn, isGun, isInfantry, isPlaced, isRaised, profileOf, sightBlocker, turnBetween, type Placed,
} from './field.ts';
import { EXTRAS, MAX_DISORDER, type BattleEvent, type BattleRules, type BattleUnit, type BattleView, type BattleValues, type Cover, type Extra, type Modifier, type Refusal } from './types.ts';

const numberIn = (profile: WeaponProfile, prefix: string): number | undefined => {
  const found = profile.characteristics?.find((name) => name.startsWith(prefix));
  return found === undefined ? undefined : Number.parseInt(found.slice(prefix.length), 10);
};

/** Shots of each weapon in the battle. */
const ammunitionOf = (profile: WeaponProfile): number =>
  numberIn(profile, 'limited-ammunition-') ?? (profile.characteristics?.includes('one-shot') ? 1 : Infinity);

export const isScarce = (profile: WeaponProfile): boolean => ammunitionOf(profile) !== Infinity;

/** The computer asks for them very often. */
const ranges = new Map<string, [number, number, number]>();

/** Range modifier such as "24/6/-1": free distance, step and modifier of each step. */
function distanceModifier({ rangeModifier }: WeaponProfile, distance: number): number {
  let range = ranges.get(rangeModifier);
  if (!range) ranges.set(rangeModifier, range = rangeModifier.split('/').map(Number) as [number, number, number]);
  const [free, step, modifier] = range;
  return Math.ceil(Math.max(0, distance - free) / step) * modifier;
}

export const isMachineGun = ({ profiles }: Weapon, { values }: BattleRules) =>
  profiles.some(({ shots, rangeModifier, penetration }) =>
    !penetration && shots >= values.machineGun.shots && Number.parseInt(rangeModifier, 10) >= values.machineGun.range);

/** High explosive, unlike armour-piercing ammunition, suppresses. */
const isExplosive = ({ penetration, suppressionModifier }: WeaponProfile) => penetration !== undefined && suppressionModifier !== undefined;

/** Bursts of light weapons, which pin down even what they do not see. */
const isAutomatic = ({ penetration, suppressionModifier }: WeaponProfile) => penetration === undefined && (suppressionModifier ?? 0) < 0;

/** Checks that each hit causes to infantry and crews. */
export const checksOf = (profile: WeaponProfile): number =>
  (isExplosive(profile) ? Math.max(1, Math.ceil((numberIn(profile, 'area-') ?? 0) / 2)) : 1);

/** What the first die needs for sustained fire to add another shot. */
export const sustainedBy = (profile: WeaponProfile): number | undefined => numberIn(profile, 'sustained-fire-');

/** Infantry and crews of guns: they are worn down with checks, and cover can save them. */
export const isPeople = (unit: BattleUnit, rules: BattleRules) => isInfantry(unit, rules) || isGun(unit, rules);

export const fullHitPoints = (unit: BattleUnit, rules: BattleRules): number => {
  const profile = profileOf(unit, rules);
  return profile.hitPoints * (profile.type === 'infantry' ? profile.baseCount : 1);
};

/** Infantry cannot be better organised than its losses allow. */
export const leastDisorder = (unit: BattleUnit, rules: BattleRules): number =>
  isInfantry(unit, rules) ? Math.min(MAX_DISORDER, fullHitPoints(unit, rules) - unit.hitPoints) : 0;

/** The points of organisation lost, as counters beside a unit: those of its casualties, which stay, and those that it can recover. */
export function countersOf(unit: BattleUnit, rules: BattleRules): { casualties: number; organisation: number } {
  const casualties = leastDisorder(unit, rules);
  return { casualties, organisation: Math.max(0, unit.disorder - casualties) };
}

export const weaponsOf = (unit: BattleUnit, rules: BattleRules): UnitWeapon[] => profileOf(unit, rules).weapons ?? [];

/** Ammunition and ways of shooting of a weapon against targets on the ground. */
export const groundProfiles = (weapon?: Weapon): WeaponProfile[] =>
  (weapon?.profiles ?? []).filter(({ characteristics }) => !characteristics?.includes('anti-aircraft'));

const isWeakened = (unit: BattleUnit, rules: BattleRules) => isInfantry(unit, rules) && unit.hitPoints * 2 <= fullHitPoints(unit, rules);

/** Shots left for a profile, counting how many of the weapon are still in use. */
export function shotsOf(unit: BattleUnit, rules: BattleRules, index: number, profile: WeaponProfile): number {
  const { id, count } = weaponsOf(unit, rules)[index]!;
  const inUse = isWeakened(unit, rules) && !isMachineGun(rules.weapons.get(id)!, rules) ? Math.ceil(count / 2) : count;
  const left = ammunitionOf(profile) * count - (unit.used[`${index}:${profile.id}`] ?? 0);
  return Math.max(0, Math.min(profile.shots * inUse, left));
}

/** Guns and weapons in the hull only point forward. So do coaxial ones without a turret to turn them. */
export function isFixed(unit: BattleUnit, rules: BattleRules, { type }: UnitWeapon): boolean {
  if (isInfantry(unit, rules)) return false;
  return isGun(unit, rules) || type === 'hull' || (type === 'coaxial' && !weaponsOf(unit, rules).some((weapon) => weapon.type === 'turret'));
}

/** Why a unit cannot shoot at all in this phase. */
export function firingProblem(battle: BattleView, unit: BattleUnit, isWatch = false): Refusal | undefined {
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
  /** Modifiers that the players add. Those that the application already applies are ignored. */
  extras?: readonly Extra[];
  /** Cover of the target that the players choose, instead of that of the table. */
  cover?: Cover;
  /** The vehicle fires everything this turn. It has to be declared with its first shot. */
  isFull?: boolean;
}

export function extraModifier({ aim, raised, exposed, smoke }: BattleValues, extra: Extra): Modifier {
  switch (extra) {
    case 'aim': return { key: 'aim', value: aim, isAdded: true };
    case 'raised': return { key: 'raised', value: raised, isAdded: true };
    case 'exposed': return { key: 'exposed', value: exposed, isAdded: true };
    case 'lightSmoke': return { key: 'smoke', value: smoke.light, isAdded: true };
    case 'heavySmoke': return { key: 'smoke', value: smoke.heavy, isAdded: true };
  }
}

/** Modifiers that can be added to a shot: those of the rulebook that it does not have by itself. */
export const extrasFor = (modifiers: readonly RollPart[], target: BattleUnit, rules: BattleRules): Extra[] =>
  EXTRAS.filter((extra) => {
    const { key } = extraModifier(rules.values, extra);
    return !modifiers.some((modifier) => modifier.key === key && !modifier.isAdded)
      && (extra !== 'exposed' || (isInfantry(target, rules) && !modifiers.some((modifier) => modifier.key === 'open')));
  });

/** Modifiers that depend on where the target is and how it has moved. */
function shelterModifiers(rules: BattleRules, target: Placed, cover: Cover, weapon: Weapon, profile: WeaponProfile): Array<[Modifier['key'], number]> {
  const { cover: covers, open, exposed, automaticIgnoresCover } = rules.values;
  const reaches = isAutomatic(profile) && isPeople(target, rules) ? automaticIgnoresCover : 0;
  const inOpen = !isInfantry(target, rules) || cover !== 'none' ? 0 : isAutomatic(profile) && isMachineGun(weapon, rules) ? open.machineGun : open.infantry;
  const dashed = isInfantry(target, rules) && target.pace === 'dash' ? exposed : 0;
  return [['cover', Math.min(0, covers[cover] + reaches)], dashed > inOpen ? ['exposed', dashed] : ['open', inOpen]];
}

/** What a target in cover needs to avoid a casualty, if it can. */
export function saveFor(battle: BattleView, rules: BattleRules, target: Placed, from: Point, profile: WeaponProfile, at: Point = target.at, cover: Cover = coverOf(battle, rules, target, from, at)): Pick<DieRequest, 'need' | 'goal' | 'parts'> & { need: number } | undefined {
  const { save } = rules.values;
  if (cover === 'none' || !isPeople(target, rules) || distanceBetween(from, at) <= save.closeRange) return undefined;
  const explosive = isExplosive(profile) ? save.explosive : 0;
  return { goal: save[cover], need: save[cover] + explosive, parts: partsOf({ explosive: -explosive }) };
}

export interface CoverChoice {
  cover: Cover;
  /** What it adds to hit the target, with the bonus against infantry in the open. */
  modifier: number;
  /** What a casualty needs to be avoided, if it can. */
  save?: number;
}

/** What each cover would give to a target against a way of shooting. */
export const coverChoices = (battle: BattleView, rules: BattleRules, target: Placed, from: Point, weapon: Weapon, profile: WeaponProfile, at: Point = target.at): CoverChoice[] =>
  COVERS.map((cover) => ({
    cover,
    // Who has dashed is exposed in any cover.
    modifier: sum(shelterModifiers(rules, target, cover, weapon, profile).filter(([key]) => key !== 'exposed').map(([, value]) => value)),
    save: saveFor(battle, rules, target, from, profile, at, cover)?.need,
  }));

/** What a shot would be like, or why it is not possible. */
export function planShot(battle: BattleView, rules: BattleRules, unit: Placed, { weapon: index, profile: profileId, target, at = target.at, isWatch, extras = [], cover = coverOf(battle, rules, target, unit.at, at), isFull }: Aim): Shot | Refusal {
  const { values } = rules;
  const problem = firingProblem(battle, unit, isWatch);
  if (problem) return problem;
  const carried = weaponsOf(unit, rules)[index];
  const weapon = carried && rules.weapons.get(carried.id);
  const profile = weapon?.profiles.find(({ id }) => id === profileId);
  if (!carried || !weapon || !profile || profile.characteristics?.includes('anti-aircraft')) return { reason: 'profile' };
  if (!isWatch && unit.fired.includes(index)) return { reason: 'fired' };
  if ((unit.jammed[index] ?? 0) >= battle.playerTurn) return { reason: 'jammed' };
  const crew = isWatch ? undefined : crewProblem(unit, rules, index, isFull);
  if (crew) return crew;
  const shots = shotsOf(unit, rules, index, profile);
  if (shots === 0) return { reason: 'ammunition' };
  if (!profile.penetration && profileOf(target, rules).armor) return { reason: 'harmless' };
  if (isFixed(unit, rules, carried) && turnBetween(bearing(unit.at, at), unit.angle) > values.frontArc / 2) return { reason: 'arc' };
  const turret = isWatch ? undefined : turretProblem(unit, rules, index, bearing(unit.at, at));
  if (turret) return turret;
  const blocker = sightBlocker(battle, rules, unit.at, at);
  if (blocker) return { reason: 'sight', by: blocker };

  const distance = distanceBetween(unit.at, at);
  const aims = !isWatch && unit.aimTurn === battle.playerTurn && !unit.pace && !target.pace;
  const modifiers: Modifier[] = (
    [
      ['ballistic', profile.ballistic],
      ['distance', distanceModifier(profile, distance)],
      ...shelterModifiers(rules, target, cover, weapon, profile),
      ['pace', !isWatch && unit.pace && unit.pace !== 'dash' ? values.pace[unit.pace] : 0],
      ['disorder', values.disorder[unit.disorder] ?? 0],
      ['raised', isRaised(battle, unit.at) && !isRaised(battle, at) ? values.raised : 0],
      ['aim', aims ? values.aim : 0],
      ['watch', isWatch ? values.watch : 0],
      ['fullFire', !isWatch && isFullFire(unit, rules, index, isFull) ? values.fullFire : 0],
    ] as Array<[Modifier['key'], number]>
  ).flatMap(([key, value]) => (value === 0 && key !== 'ballistic' ? [] : [{ key, value }]));
  if (extras.length > 0) for (const extra of extrasFor(modifiers, target, rules).filter((option) => extras.includes(option))) {
    const added = extraModifier(values, extra);
    // Only one kind of smoke.
    if (!modifiers.some(({ key }) => key === added.key)) modifiers.push(added);
  }
  const need = profileOf(target, rules).toHit - sum(modifiers.map(({ value }) => value));
  if (need > MAX_ROLL) return { reason: 'outOfReach' };
  return { distance, modifiers, need, shots, chance: chanceOf(need) };
}

export interface FireMode {
  profile: WeaponProfile;
  shot: Shot | Refusal;
}

/** Every way of shooting of a weapon at a target. */
export const fireModes = (battle: BattleView, rules: BattleRules, unit: Placed, aim: Omit<Aim, 'profile'>): FireMode[] =>
  groundProfiles(rules.weapons.get(weaponsOf(unit, rules)[aim.weapon]?.id ?? ''))
    .map((profile) => ({ profile, shot: planShot(battle, rules, unit, { ...aim, profile: profile.id }) }));

/** The mode with the best chance to hit, or the first one if none can shoot. */
export const bestMode = (modes: FireMode[]): FireMode | undefined => {
  const chance = ({ shot }: FireMode) => ('reason' in shot ? -1 : shot.chance);
  return modes.reduce<FireMode | undefined>((best, mode) => (!best || chance(mode) > chance(best) ? mode : best), undefined);
};

/** Values that are not 0, in their order. */
const partsOf = (values: Partial<Record<RollPart['key'], number>>): RollPart[] =>
  (Object.entries(values) as Array<[RollPart['key'], number]>).flatMap(([key, value]) => (value === 0 ? [] : [{ key, value }]));

/** What a hit does: checks of the target, points lost at once, or an impact against the armour. */
export function effectOf(target: BattleUnit, profile: WeaponProfile, rules: BattleRules): 'checks' | 'light' | 'armour' {
  if (isInfantry(target, rules) || (isGun(target, rules) && (!profile.penetration || isExplosive(profile)))) return 'checks';
  return profile.penetration ? 'armour' : 'light';
}

export const hasArmour = (unit: BattleUnit, rules: BattleRules) => Object.values(profileOf(unit, rules).armor ?? {}).some((side) => side.value > 0);

const EFFECT_ROLLS = { checks: ['suppression', 'save'], light: [], armour: ['penetration', 'resilience', 'damage', 'lost'] } as const satisfies Record<string, readonly RollKind[]>;

/** Rolls that can come after those of the shots, depending on their results. */
export const effectRolls = (target: BattleUnit, profile: WeaponProfile, rules: BattleRules, canSave = false): readonly RollKind[] =>
  EFFECT_ROLLS[effectOf(target, profile, rules)].filter((kind) =>
    (kind !== 'save' || canSave) && ((kind !== 'penetration' && kind !== 'resilience') || hasArmour(target, rules)));

/** Checks of infantry, or of the crew of a gun, for each hit, and saves of the casualties that cover can avoid. */
function suppress(target: BattleUnit, hits: number, suppression: number, save: ReturnType<typeof saveFor>, rules: BattleRules, dice: Dice): BattleEvent {
  const need = profileOf(target, rules).resilience;
  const before = { disorder: target.disorder, casualties: target.casualties };
  const all = dice.ask({ kind: 'suppression', dice: Array.from({ length: hits }, () => ({
    unit: target.id, need: need - suppression, goal: need, parts: partsOf({ suppression }),
  })) });
  // The saves do not change the organisation lost, so they can be rolled at once after every check.
  let { disorder } = target;
  const checks = all.map((roll) => {
    const isFailed = roll + suppression < need;
    // The points of the previous checks of the shot count too.
    const isCasualty = isFailed && roll === 1 && disorder >= rules.values.casualtyDisorder;
    if (isFailed) disorder = Math.min(MAX_DISORDER, disorder + (roll === 1 ? rules.values.naturalOneDisorder : 1));
    return { roll, disorder, isCasualty };
  });
  const saves = save ? dice.ask({ kind: 'save', dice: checks.filter(({ isCasualty }) => isCasualty).map(() => ({ unit: target.id, ...save })) }) : [];
  const rolls: number[] = [];
  const saved: number[] = [];
  for (const check of checks) {
    if (isOut(target, rules)) break;
    rolls.push(check.roll);
    target.disorder = check.disorder;
    if (!check.isCasualty) continue;
    if (save) {
      const roll = saves[saved.length]!;
      saved.push(roll);
      if (roll >= save.need) continue;
    }
    target.casualties += 1;
    if (isInfantry(target, rules)) target.hitPoints -= 1;
    target.bloodied = true;
  }
  return {
    type: 'check', target: target.id, rolls, suppression, need,
    disorder: target.disorder - before.disorder, casualties: target.casualties - before.casualties,
    ...(save && saved.length > 0 && { saves: { rolls: saved, need: save.need } }),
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

/** What a penetration takes by its total: some points of organisation, and hit points that are fixed or need a die. */
export function damageFor(total: number, { damage: { superficial, normal, critical } }: BattleValues): { disorder: number; hitPoints: number | Pick<DieRequest, 'bonus' | 'isD3' | 'parts'>; isCritical: boolean } {
  if (total <= superficial.upTo) return { disorder: superficial.disorder, hitPoints: superficial.hitPoints, isCritical: false };
  if (total <= normal.upTo) return { disorder: normal.disorder, hitPoints: { bonus: normal.bonus, isD3: true, parts: partsOf({ normal: normal.bonus }) }, isCritical: false };
  return { disorder: critical.disorder, hitPoints: { bonus: critical.bonus, parts: partsOf({ critical: critical.bonus }) }, isCritical: true };
}

/**
 * Every hit on a vehicle, given by its margin. Those after the one that destroys it do nothing. Each one rolls to go through the
 * armour, if there is any; then those that are stopped check the resilience, and the rest roll their damage and what it takes.
 */
function strikeArmour(target: Placed, from: Point, at: Point, profile: WeaponProfile, margins: number[], rules: BattleRules, dice: Dice): BattleEvent[] {
  const { penetrationDie: modifier } = rules.values;
  const { resilience } = profileOf(target, rules);
  const impact = impactFor(target, from, profile, rules, at);
  const { penetration, angle, armour } = impact;
  const unit = target.id;

  const goal = armour + 1;
  const entries = dice.ask({
    kind: 'penetration', dice: armour === 0 ? [] : margins.map((margin) => {
      const parts = partsOf({ penetration, angle, margin, dieModifier: modifier });
      return { unit, goal, need: goal - sum(parts.map(({ value }) => value)), parts };
    }),
  });
  const hits = margins.map((margin, index) => {
    const roll = entries[index];
    const added = roll === undefined ? 0 : roll + modifier;
    const excess = penetration + angle + margin + added - armour;
    return {
      margin, excess, isThrough: armour === 0 || excess > 0,
      die: roll === undefined ? undefined : { roll, modifier },
      parts: partsOf({ penetration, angle, margin, penetrationDie: added, armour: -armour }),
    };
  });

  const checks = dice.ask({ kind: 'resilience', dice: hits.filter(({ isThrough }) => !isThrough).map(({ parts }) => ({ unit, need: resilience, impact: parts })) });
  const through = hits.filter(({ isThrough }) => isThrough);
  const bonusOf = (excess: number) => (profile.damage ?? 0) + excess;
  const damages = dice.ask({
    kind: 'damage', dice: through.map(({ excess, parts }) => ({ unit, bonus: bonusOf(excess), parts: partsOf({ damage: profile.damage ?? 0, excess }), impact: parts })),
  }).map((roll, index) => {
    const total = roll + bonusOf(through[index]!.excess);
    return { roll, total, ...damageFor(total, rules.values) };
  });
  const losses = dice.ask({ kind: 'lost', dice: damages.flatMap(({ hitPoints }) => (typeof hitPoints === 'number' ? [] : [{ unit, ...hitPoints }])) });

  const events: BattleEvent[] = [];
  for (const { margin, die, isThrough } of hits) {
    if (isOut(target, rules)) break;
    const event = { type: 'armour', target: unit, ...impact, margin, ...(die && { die }) } as const;
    if (!isThrough) {
      const roll = checks.shift()!;
      if (roll < resilience) target.disorder = Math.min(MAX_DISORDER, target.disorder + 1);
      events.push({ ...event, check: { roll, need: resilience } });
      continue;
    }
    const { roll, total, disorder, hitPoints, isCritical } = damages.shift()!;
    const lost = typeof hitPoints === 'number' ? hitPoints : worthOf(hitPoints, losses.shift()!);
    target.hitPoints = Math.max(0, target.hitPoints - lost);
    target.disorder = Math.min(MAX_DISORDER, target.disorder + disorder);
    target.bloodied = true;
    events.push({ ...event, damage: { roll, total, lost, disorder, ...(isCritical && { isCritical }) } });
  }
  return events;
}

/** Makes a shot already checked with `planShot`. Changes both units, which must be copies. */
export function resolveShot(battle: BattleView, rules: BattleRules, unit: Placed, aim: Aim, shot: Shot, dice: Dice): BattleEvent[] {
  const { target, weapon: index, at = target.at } = aim;
  const carried = weaponsOf(unit, rules)[index]!;
  const weapon = rules.weapons.get(carried.id)!;
  const profile = weapon.profiles.find(({ id }) => id === aim.profile)!;

  const again = sustainedBy(profile);
  const die = { unit: unit.id, goal: profileOf(target, rules).toHit };
  const rolls = dice.ask({ kind: 'shot', dice: Array.from({ length: shot.shots }, () => ({ ...die, isOpen: true, need: shot.need, failsOnOne: true, parts: shot.modifiers })) }).map((roll) => [roll]);
  // The shot that sustained fire adds is rolled with the sixes.
  if (again !== undefined && rolls[0]![0]! >= again) rolls.push([]);
  // A 6 is rolled again once. The extra shot has its own first die in this step, so its 6 needs one more.
  const isUnfinished = (roll: number[]) => roll.length === 0 || (roll.length === 1 && roll[0] === 6);
  for (let open = rolls.filter(isUnfinished); open.length > 0; open = open.filter(isUnfinished)) {
    const values = dice.ask({ kind: 'again', dice: open.map((roll) => ({ ...die, ...(roll.length === 0 && { isOpen: true }), need: shot.need - sum(roll),
      // A six that already hits is only rolled again to know by how much.
      failsOnOne: roll.length === 0 || sum(roll) < shot.need,
      parts: [...shot.modifiers, ...partsOf({ rolled: sum(roll) })],
    })) });
    open.forEach((roll, index) => roll.push(values[index]!));
  }
  /** A 1 never completes a hit: with a 7, the die after the 6 needs a 2. */
  const totals = rolls.filter((roll) => roll[0] !== 1 && openTotal(roll) >= shot.need).map(openTotal);
  const key = `${index}:${profile.id}`;
  if (!aim.isWatch) noteFire(unit, rules, index, bearing(unit.at, at), aim.isFull);
  unit.fired = [...unit.fired, index];
  if (ammunitionOf(profile) !== Infinity) unit.used = { ...unit.used, [key]: (unit.used[key] ?? 0) + shot.shots };

  const events: BattleEvent[] = [{
    type: 'shot', unit: unit.id, target: target.id, weapon: weapon.id, profile: profile.id,
    distance: shot.distance, modifiers: shot.modifiers,
    ...(aim.cover && aim.cover !== coverOf(battle, rules, target, unit.at, at) && { cover: aim.cover }), toHit: profileOf(target, rules).toHit, rolls, hits: totals.length,
  }];

  const reliability = isMachineGun(weapon, rules) ? numberIn(profile, 'reliability-') : undefined;
  if (reliability !== undefined) {
    const ones = rolls.filter(([first]) => first === 1).map(() => ({ unit: unit.id, need: reliability }));
    const failures = dice.ask({ kind: 'reliability', dice: ones }).filter((roll) => roll < reliability).length;
    if (failures >= rules.values.jamFailures) {
      // Until the end of its next turn: the one after the enemy's, or the next one if it was on watch.
      unit.jammed = { ...unit.jammed, [index]: battle.playerTurn + (aim.isWatch ? 1 : 2) };
      events.push({ type: 'jam', unit: unit.id, weapon: weapon.id });
    }
  }
  if (totals.length === 0) return events;

  const effect = effectOf(target, profile, rules);
  if (effect === 'checks') {
    const perHit = checksOf(profile);
    events.push(suppress(target, totals.length * perHit, profile.suppressionModifier ?? 0, saveFor(battle, rules, target, unit.at, profile, at, aim.cover), rules, dice));
  } else if (effect === 'light') {
    const lost = Math.min(target.hitPoints, totals.length);
    target.hitPoints -= lost;
    target.bloodied = true;
    events.push({ type: 'light', target: target.id, lost });
  } else {
    const margins = totals.map((total) => Math.min(rules.values.maxMargin, total - shot.need));
    events.push(...strikeArmour(target, unit.at, at, profile, margins, rules, dice));
  }
  return events;
}

export const canShootSomething = (battle: BattleView, rules: BattleRules, unit: BattleUnit): boolean =>
  isPlaced(unit) && !firingProblem(battle, unit)
    && battle.units.some((target) => target.side !== unit.side && isPlaced(target)
      && weaponsOf(unit, rules).some(({ id }, weapon) => rules.weapons.get(id)?.profiles.some((profile) =>
        !('reason' in planShot(battle, rules, unit, { weapon, profile: profile.id, target })))));

const WITH_EFFECT = ['sustained-fire-', 'limited-ammunition-', 'one-shot', 'area-', 'heat'];

/** Special rules of a profile that do nothing in a battle yet. */
export const ignoredRules = (weapon: Weapon, profile: WeaponProfile, rules: BattleRules): string[] =>
  (profile.characteristics ?? []).filter((name) =>
    !WITH_EFFECT.some((known) => name.startsWith(known)) && !(name.startsWith('reliability-') && isMachineGun(weapon, rules)));
