/**
 * Schema of weapon entries. A firing profile stores its penetration by hand only when its
 * ammunition has no historical penetration table.
 */
import { z } from 'zod';
import { countInt, meta, nonNegative, override, positiveInt, source, text } from './common.ts';
import { WEAPON_TYPES } from './values.ts';

const rate = z.strictObject({ min: nonNegative, max: nonNegative });

const ammunition = z.strictObject({
  name: text.optional(),
  description: text.optional(),
  projectileWeightKg: z.number().positive().optional(),
  explosiveChargeKg: z.number().positive().optional(),
  /** Slope of the plate the table was measured against, from vertical. */
  penetrationAngleDeg: z.number().min(0).lt(90).optional(),
  penetrationTable: z
    .array(
      z.strictObject({
        rangeM: nonNegative,
        penetrationMM: nonNegative.optional(),
        /** Reference hit probabilities (%) against a target of 2.5 x 2 m. */
        hitProbabilityTraining: nonNegative.max(100).optional(),
        hitProbabilityCombat: nonNegative.max(100).optional(),
      }),
    )
    .optional(),
  /** Source of the table, when it is not the main source of the weapon. */
  sourceUrl: z.url().optional(),
  sourceNotes: text.optional(),
});

/** Penetration at the base distance and how it falls beyond it. */
const penetration = z.strictObject({
  base: countInt,
  baseDistance: positiveInt,
  step: positiveInt,
  modifier: z.int().max(0),
});

const profile = z.strictObject({
  id: text,
  name: text,
  shots: positiveInt,
  hitOn: z.int().min(1),
  rangeModifier: text,
  armourPenetration: countInt.optional(),
  suppressionModifier: z.int().optional(),
  characteristics: z.array(text).optional(),
});

const weaponShape = z.strictObject({
  ...meta,
  type: z.enum(WEAPON_TYPES),
  historical: z.strictObject({
    caliberMM: z.number().positive().optional(),
    barrelLength: text.optional(),
    mounting: z.array(text).optional(),
    muzzleVelocityMps: z.record(z.string(), z.number().positive()).optional(),
    rateOfFirePerMinute: z.strictObject({ theoretical: rate, combat: rate }).optional(),
    typicalAmmunition: z.array(text).optional(),
    /** Keyed by the id of the firing profile that uses it. */
    ammunition: z.record(z.string(), ammunition).optional(),
    notes: text.optional(),
    ...source,
  }),
  game: z.strictObject({ profiles: z.array(profile).min(1) }),
  /** Exceptions to the calculated penetration, keyed by firing profile. */
  overrides: z.record(z.string(), override(penetration)).optional(),
});

export type WeaponEntry = z.infer<typeof weaponShape>;
export type WeaponProfileEntry = z.infer<typeof profile>;
export type AmmunitionData = z.infer<typeof ammunition>;
export type PenetrationValues = z.infer<typeof penetration>;

/** Table rows that can be used to calculate penetration. */
export function penetrationRows(ammo: AmmunitionData | undefined) {
  return (ammo?.penetrationTable ?? []).flatMap(({ rangeM, penetrationMM }) =>
    penetrationMM === undefined ? [] : [{ rangeM, penetrationMM }],
  );
}

export const weaponEntrySchema = weaponShape.superRefine((entry, ctx) => {
  const report = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });

  if (entry.from > entry.to) report(['from'], 'must not be later than "to"');
  if (!entry.reviewedAt) report(['reviewedAt'], 'is required with historical data');

  const profileIds = new Set(entry.game.profiles.map(({ id }) => id));
  if (profileIds.size !== entry.game.profiles.length) report(['game', 'profiles'], 'must have unique ids');

  for (const [id, ammo] of Object.entries(entry.historical.ammunition ?? {})) {
    const path = ['historical', 'ammunition', id];
    if (!profileIds.has(id)) report(path, 'has no firing profile with this id');
    const rows = penetrationRows(ammo);
    if (rows.length === 0) continue;
    if (rows.length < 2) report([...path, 'penetrationTable'], 'needs penetration for at least two ranges');
    if (ammo.penetrationAngleDeg === undefined) report([...path, 'penetrationAngleDeg'], 'is required with a table');
    if (rows.some((row, i) => i > 0 && row.rangeM <= rows[i - 1]!.rangeM)) {
      report([...path, 'penetrationTable'], 'must be sorted by range');
    }
  }

  entry.game.profiles.forEach((item, index) => {
    const calculated = penetrationRows(entry.historical.ammunition?.[item.id]).length > 0;
    if (calculated && item.armourPenetration !== undefined) {
      report(['game', 'profiles', index, 'armourPenetration'], 'is calculated and must not be stored');
    }
    if (!calculated && entry.overrides?.[item.id]) {
      report(['overrides', item.id], 'replaces a value that is not calculated');
    }
  });
});
