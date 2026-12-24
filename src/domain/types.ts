/**
 * Domain types used across the application. Entry types are inferred from the schemas;
 * `Unit` and `Weapon` are the result of applying the ruleset to them.
 */
import type { CalculatedField } from './ruleset/calculated.ts';
import type { MovementProfile, UnitWeapon } from './schema/unit.ts';
import type { PenetrationValues, WeaponEntry, WeaponProfileEntry } from './schema/weapon.ts';
import type { Facing, FactionId, ResourceKey, TowedType, UnitRole, VehicleType, WeaponType } from './schema/values.ts';

export * from './schema/values.ts';
export type { CalculatedField } from './ruleset/calculated.ts';
export type { CompanyGroup, CompanyRule, CompanySlot, CompanyType } from './schema/organisation.ts';
export type { Ruleset } from './schema/ruleset.ts';
export type {
  InfantryEntry,
  MovementProfile,
  TowedEntry,
  UnitEntry,
  UnitWeapon,
  VehicleEntry,
} from './schema/unit.ts';
export type { AmmunitionData, WeaponEntry } from './schema/weapon.ts';

/** Rule keyword such as `radio` or `transport-10`; the schema lists the valid ones. */
export type UnitKeyword = string;

/** Armour of one facing: its game value and the plate it comes from. */
export interface ArmorFacing {
  value: number;
  armorMM: number;
  armorInclination: number;
  notes?: string;
}
export type UnitArmorProfile = Record<Facing, ArmorFacing>;

/** Values the ruleset can calculate for a unit. */
export interface CalculatedValues {
  cost: number;
  hitPoints: number;
  toHit: number;
  movement: MovementProfile;
  armor: Record<Facing, number>;
}

/** A hand-written value in use instead of the calculated one. */
export type UnitExceptions = {
  [Field in CalculatedField]?: { reason: string; calculated: CalculatedValues[Field] };
};

interface BaseUnit {
  id: string;
  name: string;
  /** For where there is little room. The same as `name` when that one is short. */
  shortName: string;
  faction: FactionId;
  /** Functions it can play in a company. */
  roles?: UnitRole[];
  /** Years the unit was available, both inclusive. */
  from: number;
  to: number;
  imageUrl?: string;
  cost: number;
  /** Total damage the unit takes before it is removed. */
  hitPoints: number;
  /** Total needed to hit this unit. */
  toHit: number;
  movement: MovementProfile;
  resilience: number;
  recover: number;
  morale: number;
  resourceCosts?: Partial<Record<ResourceKey, number>>;
  weapons?: UnitWeapon[];
  keywords?: UnitKeyword[];
  exceptions: UnitExceptions;
}

export interface InfantryUnit extends BaseUnit {
  type: 'infantry';
  members: number;
  baseCount: number;
  armor?: never;
}

export interface VehicleUnit extends BaseUnit {
  type: VehicleType | TowedType;
  /** Losses that remove a unit without armour. */
  casualtiesThreshold?: number;
  /** Check needed to cross obstacles or force a way through rough ground. */
  overrun?: number;
  armor?: UnitArmorProfile;
}

export type Unit = InfantryUnit | VehicleUnit;

/** Penetration of a firing profile. Hand-written values do not change with distance. */
export type Penetration = { base: number } & (
  | ({ calculated: true; exception?: { reason: string; calculated: PenetrationValues } } & PenetrationValues)
  | { calculated: false }
);

export type WeaponProfile = Omit<WeaponProfileEntry, 'armourPenetration'> & {
  penetration?: Penetration;
  /** Added to the roll of damage. Only profiles that can penetrate armour have it. */
  damage?: number;
};

export interface Weapon {
  id: string;
  name: string;
  faction: FactionId;
  /** Years the weapon was available, both inclusive. */
  from: number;
  to: number;
  type: WeaponType;
  rateOfFirePerMinute?: WeaponEntry['historical']['rateOfFirePerMinute'];
  profiles: WeaponProfile[];
}
