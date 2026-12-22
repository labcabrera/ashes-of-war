/**
 * Unit search: which units match a set of filters and in what order they are listed.
 */
import { usualPenetration } from '../ruleset/derive.ts';
import { keywordFamily } from '../keywords.ts';
import type { Unit, UnitKeyword, UnitType, Weapon } from '../types.ts';
import { matchesCatalogueFilters, type CatalogueFilters } from './filters.ts';

export interface UnitFilters extends CatalogueFilters<UnitType> {
  /** Units with any of them. */
  /** Without their value: `transport` finds every capacity. */
  keywords: UnitKeyword[];
  /** Id of a weapon the unit carries. */
  weapon?: string;
  costMin?: number;
  costMax?: number;
}

export const UNIT_SORT_KEYS = ['name', 'cost', 'frontArmour', 'roadSpeed', 'penetration'] as const;
export type UnitSortKey = (typeof UNIT_SORT_KEYS)[number];

export interface UnitSort {
  key: UnitSortKey;
  descending: boolean;
}

export function filterUnits(units: Unit[], filters: UnitFilters): Unit[] {
  const { keywords, weapon, costMin = -Infinity, costMax = Infinity } = filters;
  return units.filter(
    (unit) =>
      matchesCatalogueFilters(unit, filters) &&
      (keywords.length === 0 || keywords.some((family) => unit.keywords?.some((keyword) => keywordFamily(keyword) === family))) &&
      (!weapon || Boolean(unit.weapons?.some(({ id }) => id === weapon))) &&
      unit.cost >= costMin &&
      unit.cost <= costMax,
  );
}

/** Units without the value go last in both directions; ties are listed by name. */
export function sortUnits(units: Unit[], { key, descending }: UnitSort, weaponsById: ReadonlyMap<string, Weapon>): Unit[] {
  const direction = descending ? -1 : 1;
  if (key === 'name') return [...units].sort((a, b) => direction * a.name.localeCompare(b.name));

  function valueOf(unit: Unit): number | undefined {
    if (key === 'cost') return unit.cost;
    if (key === 'frontArmour') return unit.armor?.front.value;
    if (key === 'roadSpeed') return unit.movement?.dash.road || undefined;
    const penetrations = (unit.weapons ?? []).map(({ id }) => {
      const weapon = weaponsById.get(id);
      return weapon ? usualPenetration(weapon) : 0;
    });
    return Math.max(0, ...penetrations) || undefined;
  }

  return units
    .map((unit) => ({ unit, value: valueOf(unit) }))
    .sort((a, b) => {
      if (a.value === b.value) return a.unit.name.localeCompare(b.unit.name);
      if (a.value === undefined) return 1;
      if (b.value === undefined) return -1;
      return direction * (a.value - b.value);
    })
    .map(({ unit }) => unit);
}
