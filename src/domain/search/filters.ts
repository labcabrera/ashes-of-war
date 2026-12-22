/**
 * Filters shared by the unit and weapon searches.
 */
import type { FactionId } from '../types.ts';

export interface CatalogueFilters<T extends string> {
  name: string;
  factions: FactionId[];
  types: T[];
  /** Limits left out do not restrict the search. */
  yearFrom?: number;
  yearTo?: number;
}

interface CatalogueItem<T extends string> {
  name: string;
  faction: FactionId;
  type: T;
  from: number;
  to: number;
}

export function matchesCatalogueFilters<T extends string>(item: CatalogueItem<T>, filters: CatalogueFilters<T>): boolean {
  const { factions, types, yearFrom = -Infinity, yearTo = Infinity } = filters;
  return (
    item.name.toLowerCase().includes(filters.name.trim().toLowerCase()) &&
    (factions.length === 0 || factions.includes(item.faction)) &&
    (types.length === 0 || types.includes(item.type)) &&
    item.to >= yearFrom &&
    item.from <= yearTo
  );
}

export function countByType<T extends string>(items: Array<{ type: T }>, types: readonly T[]): Record<T, number> {
  const counts = Object.fromEntries(types.map((type) => [type, 0])) as Record<T, number>;
  for (const { type } of items) counts[type] += 1;
  return counts;
}
