/**
 * useWeaponData - weapon search of the catalogue, mirroring useUnitData.
 */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { allWeapons } from '../data/catalogue';
import { type CatalogueFilters, countByType, matchesCatalogueFilters } from '../domain/search/filters';
import { type FactionId, WEAPON_TYPES, type WeaponType } from '../domain/types';
import { rangeOf, useCatalogueParams } from './useCatalogueParams';

const availableFactions = [...new Set(allWeapons.map((weapon) => weapon.faction))].sort();
const yearBounds = rangeOf(allWeapons, (weapon) => weapon.from, (weapon) => weapon.to);

export function useWeaponData() {
  const { t } = useTranslation();
  const params = useCatalogueParams();
  const { update } = params;

  const filters: CatalogueFilters<WeaponType> = {
    name: params.text('name'),
    factions: params.options('faction', availableFactions),
    types: params.options('type', WEAPON_TYPES),
    yearFrom: params.number('from', yearBounds),
    yearTo: params.number('to', yearBounds),
  };

  const search = JSON.stringify(filters);
  const { weapons, typeCounts, totalCount } = useMemo(() => {
    const current = JSON.parse(search) as CatalogueFilters<WeaponType>;
    const ofAnyType = allWeapons.filter((weapon) => matchesCatalogueFilters(weapon, { ...current, types: [] }));
    return {
      weapons: ofAnyType
        .filter((weapon) => matchesCatalogueFilters(weapon, current))
        .sort(
          (a, b) =>
            t(`weapons.types.${a.type}`).localeCompare(t(`weapons.types.${b.type}`)) || a.name.localeCompare(b.name),
        ),
      typeCounts: countByType(ofAnyType, WEAPON_TYPES),
      totalCount: ofAnyType.length,
    };
  }, [search, t]);

  return {
    weapons,
    filters,
    availableFactions,
    yearBounds,
    typeCounts,
    totalCount,
    setName: (name: string) => update({ name }, { replace: true }),
    setFactions: (faction: FactionId[]) => update({ faction }),
    setTypes: (type: WeaponType[]) => update({ type }),
    setYearRange: ([from, to]: [number, number]) =>
      update(
        { from: from > yearBounds.min ? from : undefined, to: to < yearBounds.max ? to : undefined },
        { replace: true },
      ),
  };
}
