/**
 * UnitList - renders unit cards or a compact selectable table.
 * Out-of-year units remain visible at reduced opacity (FR-019).
 */
import {
  Box,
  Chip,
  Collapse,
  IconButton,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { Fragment, useMemo, useState } from 'react';
import PageLink from '../common/PageLink';
import { useTranslation } from 'react-i18next';
import type { Unit, UnitWeapon } from '../../domain/types';
import { weaponsById } from '../../data/catalogue';
import { factionFlagUrl } from '../../utils/images';
import { formatUnitKeyword } from '../../utils/unitKeywords';
import WeaponProfilesTable from '../weapons/WeaponProfilesTable';
import GameIcon, { IconLabel } from '../symbols/GameIcon';
import TravellingPhoto from '../common/TravellingPhoto';
import UnitCard from './UnitCard';

interface Props {
  units: Unit[];
  viewMode: 'cards' | 'table';
  /** Splits the table by unit type, keeping the order of the units inside each one. */
  groupByType?: boolean;
  onSelect: (unit: Unit) => void;
}

const movementSpeeds = ['tactical', 'cruise', 'dash'] as const;
const movementTerrains = ['road', 'crossCountry', 'rough'] as const;
function armourSummary(unit: Unit) {
  if (!unit.armor) return '-';
  const { front, side, rear, exposed } = unit.armor;
  return `${front.value}/${side.value}/${rear.value}/${exposed.value}`;
}

function weaponName(assignment: UnitWeapon) {
  return weaponsById.get(assignment.id)?.name ?? assignment.id;
}

function weaponHref(weaponId: string) {
  return `/weapons/${encodeURIComponent(weaponId)}`;
}

function CostResourcesCell({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  const resources = Object.entries(unit.resourceCosts ?? {}) as Array<[keyof NonNullable<Unit['resourceCosts']>, number]>;

  return (
    <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', minWidth: 150 }}>
      <Tooltip title={t('common.cost')}>
        <Chip
          icon={<GameIcon icon="cost" />}
          label={unit.cost}
          size="small"
          color="secondary"
          variant="outlined"
          aria-label={`${t('common.cost')}: ${unit.cost}`}
        />
      </Tooltip>
      {resources.map(([resource, value]) => {
        const label = t(`army.resources.${resource}`, { defaultValue: resource });

        return (
          <Tooltip key={resource} title={label}>
            <Chip
              icon={<GameIcon icon={resource} />}
              label={value}
              size="small"
              variant="outlined"
              aria-label={`${label}: ${value}`}
            />
          </Tooltip>
        );
      })}
    </Stack>
  );
}

function MovementCell({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  const rows = movementSpeeds
    .map((speed) => ({
      speed,
      values: movementTerrains
        .map((terrain) => ({
          terrain,
          value: unit.movement[speed][terrain],
        }))
        .filter(({ value }) => value !== 0),
    }))
    .filter(({ values }) => values.length > 0);

  if (rows.length === 0) {
    return (
      <Typography variant="caption" color="text.disabled">
        -
      </Typography>
    );
  }

  return (
    <Stack spacing={0.25} aria-label={t('units.detail.movement.title')}>
      {rows.map(({ speed, values }) => {
        return (
          <Stack key={speed} direction="row" spacing={0.75} sx={{ alignItems: 'center', minHeight: 20 }}>
            <Tooltip title={t(`units.detail.movement.${speed}`)}>
              <GameIcon
                icon={speed}
                color="secondary"
                sx={{ fontSize: 16, flexShrink: 0 }}
              />
            </Tooltip>
            <Typography variant="caption" sx={{ fontWeight: 700, minWidth: 48 }}>
              {t(`units.detail.movement.${speed}`)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {values.map(({ value }) => value).join('/')}
            </Typography>
          </Stack>
        );
      })}
    </Stack>
  );
}

function WeaponsCell({ unit }: { unit: Unit }) {
  const assignments = unit.weapons ?? [];

  if (assignments.length === 0) {
    return (
      <Typography variant="caption" color="text.disabled">
        -
      </Typography>
    );
  }

  return (
    <Stack spacing={0.25}>
      {assignments.map((assignment, index) => (
        <Link
          key={`${assignment.type}-${assignment.id}-${index}`}
          component={PageLink}
          to={weaponHref(assignment.id)}
          underline="hover"
          color="secondary.light"
          sx={{
            display: 'block',
            fontSize: '0.98rem',
            fontWeight: 600,
            lineHeight: 1.35,
          }}
        >
          {assignment.count} x {weaponName(assignment)}
        </Link>
      ))}
    </Stack>
  );
}

function ProfileValue({
  label,
  value,
}: {
  label: string;
  value?: number;
}) {
  return (
    <Tooltip title={label}>
      <Typography
        component="span"
        variant="body2"
        aria-label={`${label}: ${value === undefined ? '-' : `${value}+`}`}
        sx={{ fontWeight: value === undefined ? 400 : 700, color: value === undefined ? 'text.disabled' : 'text.primary' }}
      >
        {value === undefined ? '-' : `${value}+`}
      </Typography>
    </Tooltip>
  );
}

function EquippedWeaponsTable({ assignments }: { assignments: UnitWeapon[] }) {
  const { t } = useTranslation();

  return (
    <Paper variant="outlined" sx={{ p: 1 }}>
      <WeaponProfilesTable
        label={t('units.table.equippedWeapons')}
        assignments={assignments.map((assignment) => ({ ...assignment, weapon: weaponsById.get(assignment.id) }))}
      />
    </Paper>
  );
}

export default function UnitList({ units, viewMode, groupByType = false, onSelect }: Props) {
  const { t } = useTranslation();
  const [expandedUnitIds, setExpandedUnitIds] = useState<Set<string>>(() => new Set());
  const groupedUnits = useMemo(() => {
    if (!groupByType) return [{ type: undefined, label: '', items: units }];
    const groups = new Map<Unit['type'], Unit[]>();
    for (const unit of units) {
      const group = groups.get(unit.type) ?? [];
      group.push(unit);
      groups.set(unit.type, group);
    }
    return [...groups.entries()].map(([type, items]) => ({
      type,
      label: t(`units.types.${type}`),
      items,
    })).sort((a, b) => a.label.localeCompare(b.label));
  }, [units, groupByType, t]);

  function toggleWeapons(unitId: string) {
    setExpandedUnitIds((current) => {
      const next = new Set(current);
      if (next.has(unitId)) {
        next.delete(unitId);
      } else {
        next.add(unitId);
      }
      return next;
    });
  }

  if (units.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ mt: 4, textAlign: 'center' }}>
        {t('units.noResults')}
      </Typography>
    );
  }

  if (viewMode === 'table') {
    return (
      <TableContainer component={Paper}>
        <Table
          size="small"
          aria-label={t('catalogue.tabs.units')}
          sx={{
            minWidth: 1280,
            '& > thead > tr > th': {
              fontSize: '1rem',
              fontWeight: 700,
            },
            '& > tbody > tr > td': {
              fontSize: '1.05rem',
            },
            '& > tbody > tr > td .MuiTypography-body2': {
              fontSize: '1.05rem',
            },
            '& > tbody > tr > td .MuiTypography-caption': {
              fontSize: '0.98rem',
            },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell>{t('units.table.actions')}</TableCell>
              <TableCell>{t('common.name')}</TableCell>
              <TableCell>{t('common.faction')}</TableCell>
              <TableCell align="right"><IconLabel icon="resilience">{t('units.detail.resilience')}</IconLabel></TableCell>
              <TableCell align="right"><IconLabel icon="recover">{t('units.detail.recover')}</IconLabel></TableCell>
              <TableCell align="right"><IconLabel icon="morale">{t('units.detail.morale')}</IconLabel></TableCell>
              <TableCell><IconLabel icon="movement">{t('units.detail.movement.title')}</IconLabel></TableCell>
              <TableCell><IconLabel icon="armour">{t('units.detail.armour')}</IconLabel></TableCell>
              <TableCell>{t('units.detail.keywords')}</TableCell>
              <TableCell><IconLabel icon="weapons">{t('units.detail.weapons')}</IconLabel></TableCell>
              <TableCell>{t('units.table.costs')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {groupedUnits.map((group) => (
              <Fragment key={group.type ?? 'all'}>
                {group.type && <TableRow>
                  <TableCell
                    colSpan={11}
                    sx={{
                      bgcolor: 'action.hover',
                      color: 'secondary.main',
                      fontWeight: 700,
                    }}
                  >
                    {group.label}
                    <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                      ({group.items.length})
                    </Typography>
                  </TableCell>
                </TableRow>}
                {group.items.map((unit) => {
                  const factionLabel = t(`factions.${unit.faction}`, unit.faction);
                  const keywords = unit.keywords?.map((keyword) => formatUnitKeyword(keyword, t)).join(' · ') ?? '-';
                  const assignments = unit.weapons ?? [];
                  const isExpanded = expandedUnitIds.has(unit.id);

                  return (
                    <Fragment key={unit.id}>
                      <TableRow hover>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <Tooltip title={t('common.view')}>
                            <IconButton size="small" onClick={() => onSelect(unit)} aria-label={t('common.view')}>
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title={isExpanded ? t('units.table.hideWeapons') : t('units.table.showWeapons')}>
                            <span>
                              <IconButton
                                size="small"
                                onClick={() => toggleWeapons(unit.id)}
                                aria-label={isExpanded ? t('units.table.hideWeapons') : t('units.table.showWeapons')}
                                aria-expanded={isExpanded}
                                disabled={assignments.length === 0}
                              >
                                {isExpanded ? (
                                  <KeyboardArrowUpIcon fontSize="small" />
                                ) : (
                                  <KeyboardArrowDownIcon fontSize="small" />
                                )}
                              </IconButton>
                            </span>
                          </Tooltip>
                        </TableCell>
                        <TableCell sx={{ minWidth: 220 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {unit.name}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <Tooltip title={factionLabel}>
                            <Box
                              component="img"
                              src={factionFlagUrl(unit.faction)}
                              alt={factionLabel}
                              sx={{
                                display: 'block',
                                width: 36,
                                height: 24,
                                borderRadius: 0.5,
                                objectFit: 'cover',
                                border: 1,
                                borderColor: 'divider',
                              }}
                            />
                          </Tooltip>
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          <ProfileValue label={t('units.detail.resilience')} value={unit.resilience} />
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          <ProfileValue label={t('units.detail.recover')} value={unit.recover} />
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          <ProfileValue label={t('units.detail.morale')} value={unit.morale} />
                        </TableCell>
                        <TableCell sx={{ minWidth: 240 }}>
                          <Tooltip title={t('units.table.movementHelp')}>
                            <Box>
                              <MovementCell unit={unit} />
                            </Box>
                          </Tooltip>
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          <Typography variant="caption" title={t('units.table.armourHelp')}>
                            {armourSummary(unit)}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ minWidth: 170 }}>
                          <Typography variant="caption">{keywords}</Typography>
                        </TableCell>
                        <TableCell sx={{ minWidth: 260 }}>
                          <WeaponsCell unit={unit} />
                        </TableCell>
                        <TableCell sx={{ minWidth: 170 }}>
                          <CostResourcesCell unit={unit} />
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell colSpan={11} sx={{ py: 0, borderBottom: isExpanded ? undefined : 0 }}>
                          <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                            <Box sx={{ py: 1.5, px: 2 }}>
                              <Typography variant="subtitle2" sx={{ mb: 1, color: 'secondary.main' }}>
                                {t('units.table.equippedWeapons')}
                              </Typography>
                              {assignments.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">
                                  {t('units.detail.unarmed')}
                                </Typography>
                              ) : (
                                <EquippedWeaponsTable assignments={assignments} />
                              )}
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    </Fragment>
                  );
                })}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
        gap: 2.5,
      }}
    >
      {units.map((unit, index) => (
        <TravellingPhoto key={unit.id} index={index} to={`/units/${encodeURIComponent(unit.id)}`}>
          <UnitCard unit={unit} onClick={() => onSelect(unit)} />
        </TravellingPhoto>
      ))}
    </Box>
  );
}
