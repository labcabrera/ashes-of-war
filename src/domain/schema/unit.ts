/**
 * Schemas of unit entries: infantry, vehicles (aircraft included) and towed weapons.
 *
 * `historical` holds sourced facts, `game` only the hand-written values, and `overrides`
 * the justified exceptions to calculated values.
 */
import { z } from 'zod';
import { calculatedFields } from '../ruleset/calculated.ts';
import { countInt, d6Target, meta, nonNegative, override, positiveInt, source, text, year } from './common.ts';
import { ARMOURED_TYPES, MOUNT_KEYWORDS, RESOURCE_KEYS, TOWED_TYPES, UNIT_ROLES, VEHICLE_TYPES, WEAPON_MOUNTS } from './values.ts';

/** Longest name that fits over a unit on the table of a battle. */
export const SHORT_NAME_LENGTH = 14;
const unitMeta = {
  ...meta,
  /** Name for where there is little room. Needed when `name` is longer than it can be. */
  shortName: text.max(SHORT_NAME_LENGTH).optional(),
};

const pace = z.strictObject({ road: nonNegative, crossCountry: nonNegative, rough: nonNegative });
export const movementSchema = z.strictObject({ tactical: pace, cruise: pace, dash: pace });

const plate = z.strictObject({
  thicknessMM: nonNegative,
  /** From vertical: 0 is a vertical plate. */
  inclinationDeg: z.number().min(0).lt(90),
  notes: text.optional(),
});
const facings = <T extends z.ZodType>(value: T) =>
  z.strictObject({ front: value, side: value, rear: value, exposed: value });

const KEYWORD =
  /^(air-support|anti-air|explosives|half-track|hq(-\d+){0,2}|independent|low-reliability|medic|open-topped|rare|radio|indirect-fire|reconnaissance|section-command-\d+-\d+|sniper|transport-\d+)$/;

const keyword = z.string().regex(KEYWORD, 'must be a supported keyword');

export const unitWeaponSchema = z.strictObject({
  id: text,
  count: positiveInt,
  type: z.enum(WEAPON_MOUNTS),
  keywords: z.array(z.enum(MOUNT_KEYWORDS)).min(1).optional(),
});

const game = {
  cost: countInt.optional(),
  hitPoints: positiveInt.optional(),
  movement: movementSchema.optional(),
  resilience: d6Target,
  recover: d6Target,
  morale: d6Target,
  resourceCosts: z.partialRecord(z.enum(RESOURCE_KEYS), positiveInt).optional(),
  weapons: z.array(unitWeaponSchema).optional(),
  keywords: z.array(keyword).optional(),
};

const overrides = z
  .strictObject({
    cost: override(countInt).optional(),
    hitPoints: override(positiveInt).optional(),
    toHit: override(positiveInt).optional(),
    movement: override(movementSchema).optional(),
    armor: override(facings(countInt)).optional(),
  })
  .optional();

const built = {
  manufacturer: text.optional(),
  modelFamily: text.optional(),
  crew: positiveInt.optional(),
  unitsBuilt: positiveInt.optional(),
  productionStart: year.optional(),
  productionEnd: year.optional(),
  ...source,
};

const roles = z.array(z.enum(UNIT_ROLES)).min(1);

const infantryShape = z.strictObject({
  ...unitMeta,
  type: z.literal('infantry'),
  /** The type says nothing about what infantry does, so its role is required. */
  roles,
  /** `members` is the real strength, which may differ from the members of the unit in the game. */
  historical: z.strictObject({ members: positiveInt.optional(), ...source }),
  game: z.strictObject({ ...game, members: positiveInt, baseCount: positiveInt }),
  overrides,
});

const vehicleShape = z.strictObject({
  ...unitMeta,
  type: z.enum(VEHICLE_TYPES),
  roles: roles.optional(),
  historical: z.strictObject({
    ...built,
    combatWeightTons: z.number().positive(),
    engine: text.optional(),
    speedKmh: z
      .strictObject({ road: nonNegative, offRoad: nonNegative, sustainedMarch: nonNegative.optional() })
      .optional(),
    armor: facings(plate).optional(),
  }),
  game: z.strictObject({ ...game, overrun: d6Target.optional(), casualtiesThreshold: positiveInt.optional() }),
  overrides,
});

const towedShape = z.strictObject({
  ...unitMeta,
  type: z.enum(TOWED_TYPES),
  roles: roles.optional(),
  historical: z.strictObject({ ...built, combatWeightTons: z.number().positive() }),
  game: z.strictObject({ ...game, casualtiesThreshold: positiveInt }),
  overrides,
});

export type InfantryEntry = z.infer<typeof infantryShape>;
export type VehicleEntry = z.infer<typeof vehicleShape>;
export type TowedEntry = z.infer<typeof towedShape>;
export type UnitEntry = InfantryEntry | VehicleEntry | TowedEntry;
export type UnitWeapon = z.infer<typeof unitWeaponSchema>;
export type MovementProfile = z.infer<typeof movementSchema>;

/** Rules that involve several fields of an entry. */
function checkEntry(entry: UnitEntry, ctx: z.RefinementCtx) {
  const report = (path: string[], message: string) => ctx.addIssue({ code: 'custom', path, message });

  if (entry.from > entry.to) report(['from'], 'must not be later than "to"');
  if (!entry.reviewedAt) report(['reviewedAt'], 'is required with historical data');

  if ('productionStart' in entry.historical) {
    const { productionStart = -Infinity, productionEnd = Infinity } = entry.historical;
    if (entry.from < productionStart || entry.from > productionEnd) {
      report(['from'], 'must lie within the production years');
    }
  }

  if (entry.type === 'infantry' && !entry.roles.includes('medic') && !entry.game.weapons?.length) {
    report(['game', 'weapons'], 'is required for infantry other than medics');
  }

  const calculated = calculatedFields(entry);
  for (const field of ['cost', 'hitPoints', 'movement'] as const) {
    if (calculated.has(field) && entry.game[field] !== undefined) {
      report(['game', field], 'is calculated and must not be stored');
    } else if (!calculated.has(field) && entry.game[field] === undefined) {
      report(['game', field], 'is required because it is not calculated');
    }
  }
  for (const field of Object.keys(entry.overrides ?? {})) {
    if (!(calculated as ReadonlySet<string>).has(field)) {
      report(['overrides', field], 'replaces a value that is not calculated');
    }
  }

  if (ARMOURED_TYPES.includes(entry.type) && !(entry as VehicleEntry).historical.armor) {
    report(['historical', 'armor'], 'is required for this type of vehicle');
  }
}

export const infantryEntrySchema = infantryShape.superRefine(checkEntry);
export const vehicleEntrySchema = vehicleShape.superRefine(checkEntry);
export const towedEntrySchema = towedShape.superRefine(checkEntry);
