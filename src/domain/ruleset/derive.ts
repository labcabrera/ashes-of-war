/**
 * Applies a ruleset to the catalogue entries. This is the only place where game values are
 * calculated: the app, the balance page, the scripts and the tests all go through it.
 */
import type { Ruleset } from '../schema/ruleset.ts';
import type { InfantryEntry, TowedEntry, UnitEntry, VehicleEntry } from '../schema/unit.ts';
import type { WeaponEntry } from '../schema/weapon.ts';
import { FACINGS, type Facing } from '../schema/values.ts';
import type { CalculatedField, CalculatedValues, Unit, UnitArmorProfile, UnitExceptions, Weapon } from '../types.ts';
import { armourValue } from './armour.ts';
import { calculatedFields } from './calculated.ts';
import { movementFromSpeed } from './movement.ts';
import { toHitValue } from './to-hit.ts';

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

/** Every value the ruleset gives for an entry, ignoring its overrides. */
function calculateValues(entry: UnitEntry, ruleset: Ruleset): Partial<CalculatedValues> {
  const { speedKmh, armor } = isVehicle(entry) ? entry.historical : {};
  return {
    toHit: toHitValue(entry, ruleset),
    ...(speedKmh ? { movement: movementFromSpeed(speedKmh, ruleset) } : {}),
    ...(armor ? { armor: perFacing((facing) => armourValue(armor[facing], ruleset)) } : {}),
  };
}

export function deriveUnit(entry: UnitEntry, ruleset: Ruleset): Unit {
  const calculated = calculateValues(entry, ruleset);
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

  const { id, name, faction, from, to, imageUrl } = entry;
  const { resilience, recover, morale, resourceCosts, weapons, keywords } = entry.game;
  const common = {
    id, name, faction, from, to, imageUrl, resilience, recover, morale, resourceCosts, weapons, keywords,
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

export function deriveWeapon(entry: WeaponEntry): Weapon {
  return {
    id: entry.id,
    name: entry.name,
    faction: entry.faction,
    from: entry.from,
    to: entry.to,
    type: entry.type,
    rateOfFirePerMinute: entry.historical.rateOfFirePerMinute,
    profiles: entry.game.profiles,
  };
}

export function deriveCatalogue(entries: CatalogueEntries, ruleset: Ruleset): Catalogue {
  return {
    weapons: entries.weapons.map(deriveWeapon),
    units: entries.units.map((entry) => deriveUnit(entry, ruleset)),
  };
}
