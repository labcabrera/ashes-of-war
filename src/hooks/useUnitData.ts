/**
 * useUnitData - unit search of the catalogue: filters and sorting from the page address, the
 * matching units and the options to choose from.
 */
import { useMemo } from 'react';
import { allUnits, allWeapons, weaponsById } from '../data/catalogue';
import { keywordFamily } from '../domain/keywords';
import { countByType } from '../domain/search/filters';
import { filterUnits, sortUnits, UNIT_SORT_KEYS, type UnitFilters, type UnitSort } from '../domain/search/units';
import { type FactionId, UNIT_TYPES, type UnitKeyword, type UnitType } from '../domain/types';
import { rangeOf, useCatalogueParams } from './useCatalogueParams';

/** Families of keywords: every transport capacity is the same option. */
export const availableKeywords = [...new Set(allUnits.flatMap((unit) => (unit.keywords ?? []).map(keywordFamily)))].sort();
const availableFactions = [...new Set(allUnits.map((unit) => unit.faction))].sort();
const carriedIds = new Set(allUnits.flatMap((unit) => (unit.weapons ?? []).map(({ id }) => id)));
const availableWeapons = allWeapons
  .filter(({ id }) => carriedIds.has(id))
  .sort((a, b) => a.name.localeCompare(b.name));
const weaponIds = availableWeapons.map(({ id }) => id);
const yearBounds = rangeOf(allUnits, (unit) => unit.from, (unit) => unit.to);
const costBounds = rangeOf(allUnits, (unit) => unit.cost, (unit) => unit.cost);

const SORT_VALUES = UNIT_SORT_KEYS.flatMap((key) => [key, `${key}-desc`]);

export function useUnitData() {
  const params = useCatalogueParams();
  const { update } = params;

  const filters: UnitFilters = {
    name: params.text('name'),
    factions: params.options('faction', availableFactions),
    types: params.options('type', UNIT_TYPES),
    keywords: params.options('keyword', availableKeywords),
    weapon: params.option('weapon', weaponIds),
    yearFrom: params.number('from', yearBounds),
    yearTo: params.number('to', yearBounds),
    costMin: params.number('minCost', costBounds),
    costMax: params.number('maxCost', costBounds),
  };
  const sortValue = params.option('sort', SORT_VALUES) ?? 'name';
  const sort: UnitSort = {
    key: UNIT_SORT_KEYS.find((key) => key === sortValue.replace('-desc', '')) ?? 'name',
    descending: sortValue.endsWith('-desc'),
  };

  // The address is the state, so its text identifies the search.
  const search = JSON.stringify([filters, sort]);
  const { units, typeCounts, totalCount } = useMemo(() => {
    const [current, order] = JSON.parse(search) as [UnitFilters, UnitSort];
    const ofAnyType = filterUnits(allUnits, { ...current, types: [] });
    return {
      units: sortUnits(filterUnits(ofAnyType, current), order, weaponsById),
      typeCounts: countByType(ofAnyType, UNIT_TYPES),
      totalCount: ofAnyType.length,
    };
  }, [search]);

  return {
    units,
    filters,
    sort,
    availableFactions,
    availableKeywords,
    availableWeapons,
    yearBounds,
    costBounds,
    typeCounts,
    totalCount,
    setName: (name: string) => update({ name }, { replace: true }),
    setFactions: (faction: FactionId[]) => update({ faction }),
    setTypes: (type: UnitType[]) => update({ type }),
    setKeywords: (keyword: UnitKeyword[]) => update({ keyword }),
    setWeapon: (weapon?: string) => update({ weapon }),
    setYearRange: ([from, to]: [number, number]) =>
      update(
        { from: from > yearBounds.min ? from : undefined, to: to < yearBounds.max ? to : undefined },
        { replace: true },
      ),
    setCostRange: ([min, max]: [number, number]) =>
      update({ minCost: min > costBounds.min ? min : undefined, maxCost: max < costBounds.max ? max : undefined }),
    setSort: ({ key, descending }: UnitSort) =>
      update({ sort: key === 'name' && !descending ? undefined : `${key}${descending ? '-desc' : ''}` }),
  };
}
