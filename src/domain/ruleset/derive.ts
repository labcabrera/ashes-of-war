/**
 * Applies a ruleset to the catalogue entries. This is the only place where game values are
 * calculated: the app, the balance page, the scripts and the tests all go through it.
 */
import type { Ruleset } from '../schema/ruleset.ts';
import type { InfantryEntry, TowedEntry, UnitEntry, VehicleEntry } from '../schema/unit.ts';
import type { WeaponEntry } from '../schema/weapon.ts';
import { FACINGS, type Facing } from '../schema/values.ts';
import type { CalculatedField, CalculatedValues, Penetration, Unit, UnitArmorProfile, UnitExceptions, Weapon, WeaponProfile } from '../types.ts';
import { armourValue } from './armour.ts';
import { calculatedFields } from './calculated.ts';
import { damageBonus } from './damage.ts';
import { movementFromSpeed } from './movement.ts';
import { penetrationFromTable } from './penetration.ts';
import { toHitValue } from './to-hit.ts';
import { vehicleCost, vehicleHitPoints } from './vehicle.ts';

export interface CatalogueEntries {
  units: UnitEntry[];
  weapons: WeaponEntry[];
}

export interface Catalogue {
  units: Unit[];
  weapons: Weapon[];
}

const perFacing = <T>(value: (facing: Facing) => T) =>
  Object.fromEntries(FACINGS.map((facing) => [facing, value(facing)])) as Record<Facing, T>;

const isVehicle = (entry: UnitEntry): entry is VehicleEntry =>
  entry.type !== 'infantry' && !entry.type.startsWith('towed-');

/** Highest base penetration of a weapon, ignoring scarce ammunition if it also has regular one. */
export function usualPenetration({ profiles }: Weapon): number {
  const isScarce = ({ characteristics }: WeaponProfile) =>
    Boolean(characteristics?.some((name) => name.startsWith('limited-ammunition')));
  const regular = profiles.filter((profile) => !isScarce(profile));
  return Math.max(0, ...(regular.length > 0 ? regular : profiles).map(({ penetration }) => penetration?.base ?? 0));
}

/** Usual penetration of each weapon. */
type PenetrationByWeapon = ReadonlyMap<string, number>;

/** Every value the ruleset gives for an entry, ignoring its overrides. */
function calculateValues(entry: UnitEntry, ruleset: Ruleset, bestPenetration: PenetrationByWeapon): Partial<CalculatedValues> {
  const values: Partial<CalculatedValues> = { toHit: toHitValue(entry, ruleset) };
  if (!isVehicle(entry)) return values;

  const { speedKmh, armor, combatWeightTons } = entry.historical;
  if (speedKmh) values.movement = movementFromSpeed(speedKmh, ruleset);
  if (armor) values.armor = perFacing((facing) => armourValue(armor[facing], ruleset));

  if (calculatedFields(entry).has('cost')) {
    values.hitPoints = vehicleHitPoints(combatWeightTons, ruleset);
    // The cost follows the values in use, so exceptions to them are paid for.
    const { overrides } = entry;
    const armour = overrides?.armor?.value ?? values.armor;
    const movement = overrides?.movement?.value ?? values.movement ?? entry.game.movement;
    values.cost = vehicleCost(
      {
        frontArmour: armour?.front ?? 0,
        sideArmour: armour?.side ?? 0,
        penetration: Math.max(0, ...(entry.game.weapons ?? []).map(({ id }) => bestPenetration.get(id) ?? 0)),
        movement: movement?.cruise.crossCountry ?? 0,
        hitPoints: overrides?.hitPoints?.value ?? values.hitPoints,
      },
      ruleset,
    );
  }
  return values;
}

export function deriveUnit(
  entry: UnitEntry,
  ruleset: Ruleset,
  bestPenetration: PenetrationByWeapon = new Map(),
): Unit {
  const calculated = calculateValues(entry, ruleset, bestPenetration);
  const exceptions: UnitExceptions = {};
  for (const field of calculatedFields(entry)) {
    const override = entry.overrides?.[field];
    if (override) {
      (exceptions as Record<CalculatedField, unknown>)[field] = {
        reason: override.reason,
        calculated: calculated[field],
      };
    }
  }

  /** Value in use: the exception, else the calculated one, else the hand-written one. */
  function value<F extends Exclude<CalculatedField, 'armor'>>(field: F): CalculatedValues[F] {
    const handWritten = field === 'toHit' ? undefined : entry.game[field as 'cost' | 'hitPoints' | 'movement'];
    const result = entry.overrides?.[field]?.value ?? calculated[field] ?? handWritten;
    if (result === undefined) throw new Error(`Unit "${entry.id}" has no ${field}.`);
    return result as CalculatedValues[F];
  }

  const armour = entry.overrides?.armor?.value ?? calculated.armor;
  const plates = isVehicle(entry) ? entry.historical.armor : undefined;
  const armor: UnitArmorProfile | undefined =
    armour && plates
      ? perFacing((facing) => ({
          value: armour[facing],
          armorMM: plates[facing].thicknessMM,
          armorInclination: plates[facing].inclinationDeg,
          notes: plates[facing].notes,
        }))
      : undefined;

  const { id, name, faction, from, to, imageUrl, roles } = entry;
  const { resilience, recover, morale, resourceCosts, weapons, keywords } = entry.game;
  const common = {
    id, name, shortName: entry.shortName ?? name, faction, roles, from, to, imageUrl, resilience, recover, morale, resourceCosts, weapons, keywords,
    cost: value('cost'),
    hitPoints: value('hitPoints'),
    toHit: value('toHit'),
    movement: value('movement'),
    exceptions,
  };

  if (entry.type === 'infantry') {
    const { members, baseCount } = (entry as InfantryEntry).game;
    return { ...common, type: 'infantry', members, baseCount };
  }
  const { type, game } = entry as VehicleEntry | TowedEntry;
  return {
    ...common,
    type,
    armor,
    casualtiesThreshold: game.casualtiesThreshold,
    overrun: 'overrun' in game ? game.overrun : undefined,
  };
}

export function deriveWeapon(entry: WeaponEntry, ruleset: Ruleset): Weapon {
  const penetrationOf = (profileId: string, handWritten?: number): Penetration | undefined => {
    const calculated = penetrationFromTable(entry.historical.ammunition?.[profileId], ruleset);
    if (!calculated) return handWritten === undefined ? undefined : { base: handWritten, calculated: false };
    const override = entry.overrides?.[profileId];
    return override
      ? { ...override.value, calculated: true, exception: { reason: override.reason, calculated } }
      : { ...calculated, calculated: true };
  };

  return {
    id: entry.id,
    name: entry.name,
    faction: entry.faction,
    from: entry.from,
    to: entry.to,
    type: entry.type,
    rateOfFirePerMinute: entry.historical.rateOfFirePerMinute,
    profiles: entry.game.profiles.map(({ armourPenetration, ...profile }) => {
      const penetration = penetrationOf(profile.id, armourPenetration);
      return { ...profile, penetration, damage: penetration && damageBonus(profile, entry.historical.caliberMM, ruleset) };
    }),
  };
}

export function deriveCatalogue(entries: CatalogueEntries, ruleset: Ruleset): Catalogue {
  const weapons = entries.weapons.map((entry) => deriveWeapon(entry, ruleset));
  const bestPenetration = new Map(weapons.map((weapon) => [weapon.id, usualPenetration(weapon)]));
  return { weapons, units: entries.units.map((entry) => deriveUnit(entry, ruleset, bestPenetration)) };
}
