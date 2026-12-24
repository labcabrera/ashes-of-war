/**
 * Schema of the ruleset: every coefficient used to turn historical data into game values.
 */
import { z } from 'zod';
import { nonNegative, positiveInt } from './common.ts';
import { FACTION_IDS } from './values.ts';

const positive = z.number().positive();

/** Values by combat weight: the first band whose weight is not exceeded applies. */
const weightBands = z
  .array(z.strictObject({ maxTons: positive, value: positiveInt }))
  .refine((bands) => bands.every((band, i) => i === 0 || band.maxTons > bands[i - 1]!.maxTons), {
    message: 'must be sorted by weight',
  });

/** Resources granted for every 100 points of an army. */
const resourceRates = z.strictObject({ fuel: nonNegative, logistics: nonNegative, intelligence: nonNegative });

export const rulesetSchema = z.strictObject({
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'must be a version such as 1.2.0'),
  movement: z.strictObject({
    /** Inches per km/h at each pace. */
    paces: z.strictObject({ tactical: positive, cruise: positive, dash: positive }),
    /** Rough ground movement as a fraction of cross-country movement. */
    roughFactor: positive.max(1),
  }),
  /** Millimetres of vertical plate per point, for both armour and penetration. */
  armour: z.strictObject({ mmPerPoint: positive }),
  penetration: z.strictObject({
    metresPerInch: positive,
    /** Inches at which the base value is measured. */
    baseDistance: positiveInt,
    /** The distance step is rounded to a multiple of this many inches. */
    stepRounding: positiveInt,
    modifier: z.int().max(-1),
    /** Points taken from the base value, since the margin of the hit and the die are added to it in the game.
     * Rulesets from before it had none. */
    reduction: z.int().min(0).default(0),
  }),
  toHit: z.strictObject({
    infantry: positiveInt,
    aircraft: positiveInt,
    towedBands: weightBands,
    /** Towed weapons heavier than every band. */
    heavierTowed: positiveInt,
    vehicleBands: weightBands,
    /** Vehicles heavier than every band. */
    heavierVehicles: positiveInt,
  }),
  /** Damage bonus of the weapons that can penetrate armour. */
  damage: z.strictObject({
    /** The first band whose calibre is not exceeded applies. */
    calibreBands: z
      .array(z.strictObject({ maxMM: positive, value: z.int() }))
      .refine((bands) => bands.every((band, i) => i === 0 || band.maxMM > bands[i - 1]!.maxMM), {
        message: 'must be sorted by calibre',
      }),
    /** Weapons with a larger calibre than every band. */
    largerCalibres: z.int(),
    /** Shaped charges, whatever their calibre. */
    shapedCharge: z.int(),
  }),
  hitPoints: z.strictObject({ base: positiveInt, tonsPerPoint: positive, max: positiveInt }),
  /** Points added to the cost of a vehicle for each point of the value. */
  cost: z.strictObject({
    base: z.number(),
    frontArmour: nonNegative,
    sideArmour: nonNegative,
    penetration: nonNegative,
    movement: nonNegative,
    hitPoints: nonNegative,
  }),
  resources: z.strictObject({
    common: resourceRates,
    factions: z.partialRecord(z.enum(FACTION_IDS), resourceRates),
  }),
});

export type Ruleset = z.infer<typeof rulesetSchema>;
