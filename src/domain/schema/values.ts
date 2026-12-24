/**
 * Closed lists of values shared by the schemas and the interface. Kept free of Zod so that
 * using them does not add the validation library to the main bundle.
 */

export const FACTION_IDS = [
  'german',
  'soviet-union',
  'united-states',
  'united-kingdom',
  'france',
  'italy',
  'japan',
  'finland',
  'romania',
  'china',
] as const;
export type FactionId = (typeof FACTION_IDS)[number];

export const VEHICLE_TYPES = [
  'tank',
  'tank-destroyer',
  'assault-gun',
  'sp-artillery',
  'sp-anti-aircraft',
  'mechanised',
  'motorised',
  'aircraft',
] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export const TOWED_TYPES = ['towed-artillery', 'towed-anti-tank', 'towed-anti-aircraft'] as const;
export type TowedType = (typeof TOWED_TYPES)[number];

/** Every unit type, in the order used by filters and the interface. */
export const UNIT_TYPES = [
  'infantry',
  'tank',
  'tank-destroyer',
  'assault-gun',
  'sp-artillery',
  'sp-anti-aircraft',
  'mechanised',
  'motorised',
  'towed-artillery',
  'towed-anti-tank',
  'towed-anti-aircraft',
  'aircraft',
] as const;
export type UnitType = (typeof UNIT_TYPES)[number];

/** Vehicle types that must have an armour profile. */
export const ARMOURED_TYPES: readonly UnitType[] = [
  'tank',
  'tank-destroyer',
  'assault-gun',
  'sp-artillery',
  'sp-anti-aircraft',
];

export const WEAPON_TYPES = ['soft', 'hard', 'artillery', 'anti-aircraft'] as const;
export type WeaponType = (typeof WEAPON_TYPES)[number];

export const WEAPON_MOUNTS = ['normal', 'turret', 'coaxial', 'hull'] as const;
/** Rules of a weapon because of where its vehicle has it. */
export const MOUNT_KEYWORDS = ['own-gunner', 'rear-turret'] as const;
export type MountKeyword = (typeof MOUNT_KEYWORDS)[number];

export type UnitWeaponMountType = (typeof WEAPON_MOUNTS)[number];

/** Functions a unit can play in a company. Slots accept units by role; it never changes how a unit plays. */
export const UNIT_ROLES = [
  'command',
  'rifle',
  'assault',
  'armoured-infantry',
  'airborne',
  'machine-gun',
  'mortar',
  'anti-tank',
  'sniper',
  'engineer',
  'medic',
  'reconnaissance',
  'transport',
] as const;
export type UnitRole = (typeof UNIT_ROLES)[number];

export const RESOURCE_KEYS = ['fuel', 'logistics', 'intelligence'] as const;
export type ResourceKey = (typeof RESOURCE_KEYS)[number];

export const PACES = ['tactical', 'cruise', 'dash'] as const;
export type Pace = (typeof PACES)[number];

export const TERRAINS = ['road', 'crossCountry', 'rough'] as const;
export type Terrain = (typeof TERRAINS)[number];

export const FACINGS = ['front', 'side', 'rear', 'exposed'] as const;
export type Facing = (typeof FACINGS)[number];
