/**
 * UnitFullPage - full-page extended view for one unit.
 */
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Chip,
  Container,
  Link as MuiLink,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import BookmarksIcon from '@mui/icons-material/Bookmarks';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import DataObjectIcon from '@mui/icons-material/DataObject';
import DescriptionIcon from '@mui/icons-material/Description';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import HistoryEduIcon from '@mui/icons-material/HistoryEdu';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ShieldIcon from '@mui/icons-material/Shield';
import SpeedIcon from '@mui/icons-material/Speed';
import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Figures from '../components/common/Figures';
import ProfileHead from '../components/common/ProfileHead';
import Section from '../components/common/Section';
import PageLink from '../components/common/PageLink';
import { useTranslation } from 'react-i18next';
import UnitCompareDialog from '../components/units/UnitCompareDialog';
import UnitImage from '../components/units/UnitImage';
import { travellingPhotoSx } from '../components/common/photoCard';
import UnitExceptions from '../components/units/UnitExceptions';
import { allUnits, unitEntriesById, unitsById, weaponsById } from '../data/catalogue';
import type { ArmorFacing, Unit, UnitEntry, UnitWeapon, VehicleEntry } from '../domain/types';
import WeaponProfilesTable from '../components/weapons/WeaponProfilesTable';
import { getDescription } from '../i18n/descriptions';
import { useCatalogueLink } from '../hooks/useCatalogueParams';
import { motion } from '../theme';
import { formatInches } from '../utils/profileFormat';
import { formatUnitKeyword } from '../utils/unitKeywords';

const SPEEDS = ['tactical', 'cruise', 'dash'] as const;
const TERRAINS = ['road', 'crossCountry', 'rough'] as const;

function getWeapon(assignment: UnitWeapon) {
  return weaponsById.get(assignment.id);
}

function weaponLabel(assignment: UnitWeapon) {
  return `${assignment.count} x ${getWeapon(assignment)?.name ?? assignment.id}`;
}

function weaponHref(weaponId: string) {
  return `/weapons/${encodeURIComponent(weaponId)}`;
}

function armorRows(armorProfile: NonNullable<Unit['armor']>): Array<[string, ArmorFacing]> {
  return [
    ['front', armorProfile.front],
    ['side', armorProfile.side],
    ['rear', armorProfile.rear],
    ['exposed', armorProfile.exposed],
  ];
}

function checkValue(value?: number) {
  return value === undefined ? '-' : `${value}+`;
}

function WeaponAssignments({ assignments }: { assignments: UnitWeapon[] }) {
  const { t } = useTranslation();

  if (assignments.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        {t('units.detail.unarmed')}
      </Typography>
    );
  }

  return (
    <Stack spacing={1.25}>
      {assignments.map((assignment) => {
        const weapon = getWeapon(assignment);
        return (
          <Box key={`${assignment.type}-${assignment.id}`} sx={{ borderTop: 1, borderColor: 'divider', pt: 1.25 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between' }}>
              <Box>
                <Button
                  component={PageLink}
                  to={weaponHref(assignment.id)}
                  endIcon={<OpenInNewIcon fontSize="small" />}
                  sx={{ justifyContent: 'flex-start', textTransform: 'none', px: 0, fontWeight: 700 }}
                >
                  {weaponLabel(assignment)}
                </Button>
                <Typography variant="body2" color="text.secondary">
                  {t('units.weaponMounts.' + assignment.type)}
                </Typography>
              </Box>
              {weapon?.rateOfFirePerMinute && (
                <Chip
                  label={`${t('weapons.rateOfFire')}: ${weapon.rateOfFirePerMinute.combat.min}-${weapon.rateOfFirePerMinute.combat.max}`}
                  size="small"
                  variant="outlined"
                />
              )}
            </Stack>
            {weapon && (
              <Box sx={{ mt: 1 }}>
                <WeaponProfilesTable weapon={weapon} />
              </Box>
            )}
          </Box>
        );
      })}
    </Stack>
  );
}

function movementOf(unit: Unit) {
  return SPEEDS.flatMap((speed) => TERRAINS.map((terrain) => unit.movement[speed][terrain]));
}

/** Distance with a bar, compared with the longest one of the unit. */
function Distance({ inches, longest }: { inches: number; longest: number }) {
  return (
    <TableCell sx={{ minWidth: 72 }}>
      {formatInches(inches)}
      <Box
        aria-hidden
        sx={{
          height: 5,
          mt: 0.5,
          bgcolor: 'info.main',
          transformOrigin: 'left',
          animation: `grow ${motion.slow} backwards`,
          width: `${(inches / Math.max(1, longest)) * 100}%`,
        }}
      />
    </TableCell>
  );
}

function HistoricalSpecsSection({ unit, entry }: { unit: Unit; entry?: UnitEntry }) {
  const { t } = useTranslation();
  // Infantry and towed weapons use a subset of the fields of a vehicle.
  const historical = entry?.historical as Partial<VehicleEntry['historical']> | undefined;

  const fields: Array<{ label: string; value: string }> = [];
  if (historical?.crew !== undefined) {
    fields.push({ label: t('units.detail.historical.crew'), value: String(historical.crew) });
  }
  if (historical?.combatWeightTons !== undefined) {
    fields.push({ label: t('units.detail.historical.weight'), value: `${historical.combatWeightTons} t` });
  }
  if (historical?.engine) {
    fields.push({ label: t('units.detail.historical.engine'), value: historical.engine });
  }
  if (historical?.manufacturer) {
    fields.push({
      label: t('units.detail.historical.manufacturer'),
      value: historical.modelFamily ? `${historical.manufacturer} (${historical.modelFamily})` : historical.manufacturer,
    });
  }
  if (historical?.productionStart !== undefined || historical?.productionEnd !== undefined) {
    fields.push({
      label: t('units.detail.historical.production'),
      value: `${historical.productionStart ?? '?'}-${historical.productionEnd ?? '?'}`,
    });
  }
  if (historical?.unitsBuilt !== undefined) {
    fields.push({ label: t('units.detail.historical.unitsBuilt'), value: historical.unitsBuilt.toLocaleString() });
  }

  const speedRows = historical?.speedKmh
    ? ([
        ['road', historical.speedKmh.road],
        ['offRoad', historical.speedKmh.offRoad],
        ['sustainedMarch', historical.speedKmh.sustainedMarch],
      ] as const).filter(([, speed]) => speed !== undefined)
    : [];

  const armorEntries = unit.armor ? armorRows(unit.armor) : [];

  if (fields.length === 0 && speedRows.length === 0 && armorEntries.length === 0 && !historical?.sourceUrl) {
    return null;
  }

  const hasFooter = Boolean(historical?.sourceUrl);

  return (
    <Section title={t('units.detail.historical.title')} icon={HistoryEduIcon}>
      {(speedRows.length > 0 || fields.length > 0) && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            gap: 2,
            mb: armorEntries.length > 0 || hasFooter ? 2 : 0,
          }}
        >
          {speedRows.length > 0 && (
            <Box>
              <Typography variant="caption" color="text.secondary">
                {t('units.detail.historical.speed')}
              </Typography>
              <Stack>
                {speedRows.map(([key, value]) => (
                  <Typography key={key} variant="body1">
                    {t(`units.detail.historical.${key}`)}: {value} km/h
                  </Typography>
                ))}
              </Stack>
            </Box>
          )}
          {fields.map((field) => (
            <Box key={field.label}>
              <Typography variant="caption" color="text.secondary">
                {field.label}
              </Typography>
              <Typography variant="body1">{field.value}</Typography>
            </Box>
          ))}
        </Box>
      )}
      {armorEntries.length > 0 && (
        <Box sx={{ mb: hasFooter ? 2 : 0 }}>
          <Typography variant="caption" color="text.secondary">
            {t('units.detail.historical.armour')}
          </Typography>
          <Stack>
            {armorEntries.map(([facing, armor]) => (
              <Typography key={facing} variant="body1">
                {t(`units.detail.${facing}`)}: {armor.armorMM} mm · {armor.armorInclination}°
                {armor.notes ? ` — ${armor.notes}` : ''}
              </Typography>
            ))}
          </Stack>
        </Box>
      )}
      {historical?.sourceUrl && (
        <Button
          component={MuiLink}
          href={historical.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          endIcon={<OpenInNewIcon fontSize="small" />}
          sx={{ textTransform: 'none', px: 0 }}
        >
          {t('units.detail.historical.source')}
        </Button>
      )}
      {historical?.sourceNotes && (
        <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
          {historical.sourceNotes}
        </Typography>
      )}
    </Section>
  );
}

function SourceJsonSection({ source }: { source: unknown }) {
  const { t } = useTranslation();
  const sourceJson = JSON.stringify(source, null, 2);

  return (
    <Accordion disableGutters>
      <AccordionSummary
        expandIcon={<ExpandMoreIcon />}
        aria-controls="unit-source-json-content"
        id="unit-source-json-header"
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <DataObjectIcon sx={{ fontSize: 20, color: 'secondary.main' }} />
          <Typography variant="h2" sx={{ fontSize: '1.5rem' }}>
            {t('units.detail.sourceJson')}
          </Typography>
        </Stack>
      </AccordionSummary>
      <AccordionDetails sx={{ pt: 0 }}>
        <Box
          component="pre"
          sx={{
            m: 0,
            p: 2,
            maxHeight: 480,
            overflow: 'auto',
            border: 1,
            borderColor: 'divider',
            borderRadius: 1,
            bgcolor: 'background.default',
            color: 'text.secondary',
            fontFamily: 'monospace',
            fontSize: '0.8125rem',
            lineHeight: 1.55,
            whiteSpace: 'pre',
          }}
        >
          {sourceJson}
        </Box>
      </AccordionDetails>
    </Accordion>
  );
}

export default function UnitFullPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const catalogueLink = useCatalogueLink('/units');
  const { state } = useLocation();
  const { unitId } = useParams();
  const [compareDialogOpen, setCompareDialogOpen] = useState(false);
  const unit = unitsById.get(unitId ?? '');

  if (!unit) {
    return (
      <Container maxWidth="lg">
        <Button component={PageLink} {...catalogueLink} startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
          {t('units.detail.backToCatalogue')}
        </Button>
        <Typography variant="h1">{t('units.detail.notFound')}</Typography>
      </Container>
    );
  }

  const assignedWeapons = unit.weapons ?? [];
  const entry = unitEntriesById.get(unit.id);
  const description =
    getDescription('units', unit.id, i18n.resolvedLanguage) ??
    getDescription('types', unit.type, i18n.resolvedLanguage);

  return (
    <Container maxWidth="lg">
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', mb: 2 }}>
        <Button component={PageLink} {...catalogueLink} startIcon={<ArrowBackIcon />} sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}>
          {t('units.detail.backToCatalogue')}
        </Button>
        <Button
          variant="contained"
          color="secondary"
          startIcon={<CompareArrowsIcon />}
          onClick={() => setCompareDialogOpen(true)}
          sx={{ alignSelf: { xs: 'stretch', sm: 'center' } }}
        >
          {t('units.compare.action')}
        </Button>
      </Stack>

      <Stack spacing={3}>
        <ProfileHead
          title={unit.name}
          faction={unit.faction}
          facts={[t(`factions.${unit.faction}`, unit.faction), t(`units.types.${unit.type}`), `${unit.from}–${unit.to}`]}
          photo={<UnitImage unit={unit} whole sx={travellingPhotoSx} />}
        >
          <Figures
            figures={[
              { label: t('common.cost'), value: unit.cost },
              { label: t('units.detail.hitPoints'), value: unit.hitPoints },
              { label: t('units.detail.toHit'), value: unit.toHit },
              { label: t('units.detail.resilience'), value: checkValue(unit.resilience) },
              { label: t('units.detail.recover'), value: checkValue(unit.recover) },
              { label: t('units.detail.morale'), value: checkValue(unit.morale) },
              ...(unit.type === 'infantry'
                ? [
                    { label: t('units.detail.members'), value: unit.members },
                    { label: t('units.detail.baseCount'), value: unit.baseCount },
                  ]
                : []),
            ]}
          />
          {unit.resourceCosts && (
            <Stack direction="row" useFlexGap sx={{ mt: 2.5, flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
              <Typography color="text.secondary">{t('units.detail.resources')}</Typography>
              {Object.entries(unit.resourceCosts).map(([resource, cost]) => (
                <Chip key={resource} label={`${t(`army.resources.${resource}`)}: ${cost}`} size="small" />
              ))}
            </Stack>
          )}
          <UnitExceptions unit={unit} />
        </ProfileHead>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 0.85fr) minmax(0, 1.15fr)' }, gap: 3, alignItems: 'start' }}>
          <Stack spacing={3}>
            <Section title={t('units.detail.movement.title')} icon={SpeedIcon}>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('units.detail.movement.speed')}</TableCell>
                      <TableCell>{t('units.detail.movement.road')}</TableCell>
                      <TableCell>{t('units.detail.movement.crossCountry')}</TableCell>
                      <TableCell>{t('units.detail.movement.rough')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {SPEEDS.map((speed) => (
                      <TableRow key={speed}>
                        <TableCell>{t(`units.detail.movement.${speed}`)}</TableCell>
                        {TERRAINS.map((terrain) => (
                          <Distance key={terrain} inches={unit.movement[speed][terrain]} longest={Math.max(...movementOf(unit))} />
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Section>

            {unit.armor && (
              <Section title={t('units.detail.armour')} icon={ShieldIcon}>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>{t('units.detail.armourFacing')}</TableCell>
                        <TableCell align="right">{t('units.detail.armourValue')}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {armorRows(unit.armor).map(([facing, armor]) => (
                        <TableRow key={facing}>
                          <TableCell>{t(`units.detail.${facing}`)}</TableCell>
                          <TableCell align="right">{armor.value}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Section>
            )}
          </Stack>

          <Stack spacing={3}>
            <Section title={t('units.detail.weapons')} icon={GpsFixedIcon}>
              <WeaponAssignments assignments={assignedWeapons} />
            </Section>

            {unit.keywords && unit.keywords.length > 0 && (
              <Section title={t('units.detail.keywords')} icon={BookmarksIcon}>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                  {unit.keywords.map((keyword) => (
                    <Chip key={keyword} label={formatUnitKeyword(keyword, t)} color="warning" />
                  ))}
                </Stack>
              </Section>
            )}
          </Stack>
        </Box>

        <HistoricalSpecsSection unit={unit} entry={entry} />

        {description && (
          <Section title={t('units.detail.description')} icon={DescriptionIcon}>
            <Typography color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
              {description}
            </Typography>
          </Section>
        )}

        <SourceJsonSection source={entry} />
      </Stack>
      <UnitCompareDialog
        open={compareDialogOpen}
        unit={unit}
        units={allUnits}
        onClose={() => setCompareDialogOpen(false)}
        onView={(target) => {
          setCompareDialogOpen(false);
          navigate(`/units/${encodeURIComponent(unit.id)}/compare/${encodeURIComponent(target.id)}`, { state, viewTransition: true });
        }}
      />
    </Container>
  );
}
