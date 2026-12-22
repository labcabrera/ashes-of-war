/**
 * Lists the game values that differ between two versions of the catalogue.
 */
import type { FactionId, UnitType, WeaponType } from '../schema/values.ts';
import type { Unit, Weapon } from '../types.ts';
import type { Catalogue } from './derive.ts';

type Value = string | number;

export interface EntryChange {
  id: string;
  name: string;
  faction: FactionId;
  type: UnitType | WeaponType;
  /** Absent values are entries or fields that exist on one side only. */
  fields: Array<{ field: string; before?: Value; after?: Value }>;
}

/** Turns nested values into "movement.tactical.road" style fields. */
function flatten(value: unknown, path: string, into: Map<string, Value>): Map<string, Value> {
  if (value === undefined || value === null) return into;
  if (typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) flatten(child, path ? `${path}.${key}` : key, into);
  } else {
    into.set(path, typeof value === 'number' || typeof value === 'string' ? value : JSON.stringify(value));
  }
  return into;
}

function unitValues(unit: Unit): Map<string, Value> {
  const { cost, hitPoints, toHit, movement, armor, resilience, recover, morale, resourceCosts, weapons } = unit;
  const armour = armor && Object.fromEntries(Object.entries(armor).map(([facing, { value }]) => [facing, value]));
  return flatten(
    { cost, hitPoints, toHit, armour, movement, resilience, recover, morale, resourceCosts, weapons },
    '',
    new Map(),
  );
}

function weaponValues(weapon: Weapon): Map<string, Value> {
  const values = new Map<string, Value>();
  for (const profile of weapon.profiles) {
    flatten({ ...profile, id: undefined, name: undefined }, profile.id, values);
  }
  return values;
}

function changes<T extends Unit | Weapon>(before: T[], after: T[], valuesOf: (item: T) => Map<string, Value>) {
  const previous = new Map(before.map((item) => [item.id, item]));
  const current = new Map(after.map((item) => [item.id, item]));

  return [...new Set([...previous.keys(), ...current.keys()])].sort().flatMap((id): EntryChange[] => {
    const [old, now] = [previous.get(id), current.get(id)];
    const { name, faction, type } = (now ?? old) as T;
    const oldValues = old ? valuesOf(old) : new Map<string, Value>();
    const newValues = now ? valuesOf(now) : new Map<string, Value>();
    const fields = [...new Set([...oldValues.keys(), ...newValues.keys()])]
      .map((field) => ({ field, before: oldValues.get(field), after: newValues.get(field) }))
      .filter((change) => change.before !== change.after);
    return fields.length > 0 ? [{ id, name, faction, type, fields }] : [];
  });
}

export function compareCatalogues(before: Catalogue, after: Catalogue) {
  return {
    units: changes(before.units, after.units, unitValues),
    weapons: changes(before.weapons, after.weapons, weaponValues),
  };
}
