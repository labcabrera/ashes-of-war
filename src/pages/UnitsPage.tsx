/**
 * UnitsPage - tabbed unit and weapon catalogue with card/table views.
 */
import { useState } from 'react';
import {
  Box,
  Drawer,
  IconButton,
  Pagination,
  Stack,
  Tab,
  Tabs,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

import CloseIcon from '@mui/icons-material/Close';
import GridViewIcon from '@mui/icons-material/GridView';
import TableRowsIcon from '@mui/icons-material/TableRows';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { weaponsById } from '../data/catalogue';
import PageHeading from '../components/common/PageHeading';
import { useUnitData } from '../hooks/useUnitData';
import { useWeaponData } from '../hooks/useWeaponData';
import UnitFilterSidebar from '../components/units/UnitFilterSidebar';
import UnitFilterChips from '../components/units/UnitFilterChips';
import UnitList from '../components/units/UnitList';
import UnitSortControl from '../components/units/UnitSortControl';
import WeaponFilterChips from '../components/weapons/WeaponFilterChips';
import WeaponFilterSidebar from '../components/weapons/WeaponFilterSidebar';
import WeaponList from '../components/weapons/WeaponList';
import { useProfileState, type NumericRange } from '../hooks/useCatalogueParams';
import type { Unit, Weapon } from '../domain/types';

type CatalogueTab = 'units' | 'weapons';
type ViewMode = 'cards' | 'table';

/** Cards of units or weapons in each page. The table shows them all. */
const CARDS_PER_PAGE = 48;

const yearRange = (
  { yearFrom, yearTo }: { yearFrom?: number; yearTo?: number },
  bounds: NumericRange,
): [number, number] => [yearFrom ?? bounds.min, yearTo ?? bounds.max];

export default function UnitsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const profileState = useProfileState();
  const theme = useTheme();
  const isSidebarVisible = useMediaQuery(theme.breakpoints.up('md'));
  const [searchParams, setSearchParams] = useSearchParams();
  const unitSearch = useUnitData();
  const weaponSearch = useWeaponData();
  const { units, filters } = unitSearch;
  const { weapons, filters: weaponFilters } = weaponSearch;
  const activeTab: CatalogueTab = searchParams.get('tab') === 'weapons' ? 'weapons' : 'units';
  const viewMode: ViewMode = searchParams.get('view') === 'table' ? 'table' : 'cards';
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const resultCount = activeTab === 'units' ? units.length : weapons.length;
  const pageCount = viewMode === 'table' ? 1 : Math.max(1, Math.ceil(resultCount / CARDS_PER_PAGE));
  const page = Math.min(pageCount, Math.max(1, Math.trunc(Number(searchParams.get('page'))) || 1));
  const onPage = <T,>(items: T[]): T[] =>
    viewMode === 'table' ? items : items.slice((page - 1) * CARDS_PER_PAGE, page * CARDS_PER_PAGE);

  function setParam(key: string, value: string | undefined) {
    const next = new URLSearchParams(searchParams);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { flushSync: true, preventScrollReset: key !== 'page' });
  }

  // Units and weapons have different filters, so only the view is kept.
  function handleTabChange(value: CatalogueTab) {
    const next = new URLSearchParams();
    if (value === 'weapons') next.set('tab', value);
    if (viewMode === 'table') next.set('view', viewMode);
    setSearchParams(next, { preventScrollReset: true });
  }

  function handleWeaponSelect(weapon: Weapon) {
    navigate(`/weapons/${encodeURIComponent(weapon.id)}`, { state: profileState, viewTransition: true });
  }

  function handleUnitSelect(unit: Unit) {
    navigate(`/units/${encodeURIComponent(unit.id)}`, { state: profileState, viewTransition: true });
  }

  const pagination = pageCount > 1 && (
    <Pagination
      count={pageCount}
      page={page}
      onChange={(_event, value) => setParam('page', value > 1 ? String(value) : undefined)}
      color="secondary"
      sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}
    />
  );

  const sidebarProps = {
    name: filters.name,
    selectedFactions: filters.factions,
    availableFactions: unitSearch.availableFactions,
    selectedTypes: filters.types,
    typeCounts: unitSearch.typeCounts,
    totalCount: unitSearch.totalCount,
    selectedKeywords: filters.keywords,
    availableKeywords: unitSearch.availableKeywords,
    selectedWeapon: filters.weapon ? weaponsById.get(filters.weapon) : undefined,
    availableWeapons: unitSearch.availableWeapons,
    yearRange: yearRange(filters, unitSearch.yearBounds),
    yearBounds: unitSearch.yearBounds,
    costRange: [
      filters.costMin ?? unitSearch.costBounds.min,
      filters.costMax ?? unitSearch.costBounds.max,
    ] as [number, number],
    costBounds: unitSearch.costBounds,
    onNameChange: unitSearch.setName,
    onFactionsChange: unitSearch.setFactions,
    onTypesChange: unitSearch.setTypes,
    onKeywordsChange: unitSearch.setKeywords,
    onWeaponChange: unitSearch.setWeapon,
    onYearRangeChange: unitSearch.setYearRange,
    onCostRangeChange: unitSearch.setCostRange,
  };

  const weaponSidebarProps = {
    name: weaponFilters.name,
    selectedFactions: weaponFilters.factions,
    availableFactions: weaponSearch.availableFactions,
    selectedTypes: weaponFilters.types,
    typeCounts: weaponSearch.typeCounts,
    totalCount: weaponSearch.totalCount,
    yearRange: yearRange(weaponFilters, weaponSearch.yearBounds),
    yearBounds: weaponSearch.yearBounds,
    onNameChange: weaponSearch.setName,
    onFactionsChange: weaponSearch.setFactions,
    onTypesChange: weaponSearch.setTypes,
    onYearRangeChange: weaponSearch.setYearRange,
  };

  return (
    <Box>
      <PageHeading title={t('catalogue.title')} />

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 2,
          justifyContent: 'space-between',
          alignItems: { sm: 'center' },
          borderBottom: 1,
          borderColor: 'divider',
          mb: 2,
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(_event, value: CatalogueTab) => handleTabChange(value)}
          aria-label={t('catalogue.tabs.label')}
        >
          <Tab value="units" label={t('catalogue.tabs.units')} />
          <Tab value="weapons" label={t('catalogue.tabs.weapons')} />
        </Tabs>
        <ToggleButtonGroup
          value={viewMode}
          exclusive
          size="small"
          onChange={(_event, value: ViewMode | null) => {
            if (value) setParam('view', value === 'table' ? value : undefined);
          }}
          aria-label={t('catalogue.view.label')}
          sx={{ mb: { xs: 2, sm: 0 } }}
        >
          <ToggleButton value="cards" aria-label={t('catalogue.view.cards')}>
            <GridViewIcon sx={{ mr: 1 }} />
            {t('catalogue.view.cards')}
          </ToggleButton>
          <ToggleButton value="table" aria-label={t('catalogue.view.table')}>
            <TableRowsIcon sx={{ mr: 1 }} />
            {t('catalogue.view.table')}
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {activeTab === 'units' ? (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '260px minmax(0, 1fr)' },
            alignItems: 'start',
            gap: 3,
          }}
        >
          {isSidebarVisible && <UnitFilterSidebar {...sidebarProps} />}

          <Box>
            <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1, justifyContent: 'space-between', mb: 2 }}>
              <Typography color="text.secondary" sx={{ alignSelf: 'center' }}>
                {t('catalogue.results', { count: units.length })}
              </Typography>
              <UnitSortControl sort={unitSearch.sort} onChange={unitSearch.setSort} />
            </Stack>
            <UnitFilterChips
              {...sidebarProps}
              onOpenFilters={isSidebarVisible ? undefined : () => setFilterDrawerOpen(true)}
            />

            <UnitList
              units={onPage(units)}
              viewMode={viewMode}
              groupByType={unitSearch.sort.key === 'name'}
              onSelect={handleUnitSelect}
            />
            {pagination}
          </Box>

          {!isSidebarVisible && (
            <Drawer anchor="left" open={filterDrawerOpen} onClose={() => setFilterDrawerOpen(false)}>
              <Box sx={{ width: 280, p: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="h6">{t('units.sidebar.filters')}</Typography>
                  <IconButton onClick={() => setFilterDrawerOpen(false)} aria-label={t('common.close')}>
                    <CloseIcon />
                  </IconButton>
                </Box>
                <UnitFilterSidebar {...sidebarProps} />
              </Box>
            </Drawer>
          )}
        </Box>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '260px minmax(0, 1fr)' },
            alignItems: 'start',
            gap: 3,
          }}
        >
          {isSidebarVisible && <WeaponFilterSidebar {...weaponSidebarProps} />}

          <Box>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              {t('catalogue.weaponResults', { count: weapons.length })}
            </Typography>
            <WeaponFilterChips
              {...weaponSidebarProps}
              onOpenFilters={isSidebarVisible ? undefined : () => setFilterDrawerOpen(true)}
            />
            <WeaponList
              weapons={onPage(weapons)}
              selectedId={null}
              viewMode={viewMode}
              onSelect={handleWeaponSelect}
            />
            {pagination}
          </Box>

          {!isSidebarVisible && (
            <Drawer anchor="left" open={filterDrawerOpen} onClose={() => setFilterDrawerOpen(false)}>
              <Box sx={{ width: 280, p: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="h6">{t('weapons.sidebar.filters')}</Typography>
                  <IconButton onClick={() => setFilterDrawerOpen(false)} aria-label={t('common.close')}>
                    <CloseIcon />
                  </IconButton>
                </Box>
                <WeaponFilterSidebar {...weaponSidebarProps} />
              </Box>
            </Drawer>
          )}
        </Box>
      )}
    </Box>
  );
}
