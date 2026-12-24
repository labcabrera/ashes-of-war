/**
 * Penetration profile from a historical table: a base value up to a distance and a reduction
 * for every further step, such as "12 24/20/-1".
 */
import type { Ruleset } from '../schema/ruleset.ts';
import type { AmmunitionData, PenetrationValues } from '../schema/weapon.ts';
import { verticalEquivalent } from './armour.ts';

/** Table rows that can be used to calculate penetration. */
export function penetrationRows(ammo: AmmunitionData | undefined) {
  return (ammo?.penetrationTable ?? []).flatMap(({ rangeM, penetrationMM }) =>
    penetrationMM === undefined ? [] : [{ rangeM, penetrationMM }],
  );
}

interface Point {
  metres: number;
  millimetres: number;
}

/** Penetration at a distance, following the closest pair of rows. */
function interpolate(points: Point[], metres: number): number {
  const next = points.findIndex((point) => point.metres >= metres);
  const index = next === -1 ? points.length - 1 : Math.max(next, 1);
  const [a, b] = [points[index - 1]!, points[index]!];
  return a.millimetres + ((b.millimetres - a.millimetres) * (metres - a.metres)) / (b.metres - a.metres);
}

/** Millimetres lost per metre, as the slope of the least squares line. */
function lossPerMetre(points: Point[]): number {
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const x = mean(points.map(({ metres }) => metres));
  const y = mean(points.map(({ millimetres }) => millimetres));
  const covariance = points.reduce((sum, point) => sum + (point.metres - x) * (point.millimetres - y), 0);
  const variance = points.reduce((sum, point) => sum + (point.metres - x) ** 2, 0);
  return -covariance / variance;
}

export function penetrationFromTable(ammo: AmmunitionData | undefined, ruleset: Ruleset): PenetrationValues | undefined {
  const points = penetrationRows(ammo).map(({ rangeM, penetrationMM }) => ({
    metres: rangeM,
    // Armour values include the slope of the plate, so penetration has to as well.
    millimetres: verticalEquivalent(penetrationMM, ammo?.penetrationAngleDeg ?? 0),
  }));
  if (points.length < 2) return undefined;

  const { metresPerInch, baseDistance, stepRounding, modifier, reduction } = ruleset.penetration;
  const mmPerPoint = ruleset.armour.mmPerPoint;
  const baseMetres = baseDistance * metresPerInch;
  const atBase = { metres: baseMetres, millimetres: interpolate(points, baseMetres) };
  const beyond = [atBase, ...points.filter(({ metres }) => metres > baseMetres)];
  const pointsPerInch = (lossPerMetre(beyond.length > 1 ? beyond : points.slice(-2)) * metresPerInch) / mmPerPoint;

  return {
    base: Math.max(0, Math.round(atBase.millimetres / mmPerPoint) - reduction),
    baseDistance,
    step: Math.max(stepRounding, Math.round(-modifier / pointsPerInch / stepRounding) * stepRounding),
    modifier,
  };
}

/** Penetration of a profile against a target at a distance in inches. */
export function penetrationAt(profile: PenetrationValues, inches: number): number {
  const steps = Math.ceil(Math.max(0, inches - profile.baseDistance) / profile.step);
  return Math.max(0, profile.base + steps * profile.modifier);
}
