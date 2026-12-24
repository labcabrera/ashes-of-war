/**
 * UnitComparePage - side-by-side gameplay comparison for two catalogue units.
 */
import {
  Box,
  Button,
  Chip,
  Container,
  Paper,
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
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech';
import { useParams, useLocation } from 'react-router-dom';
import Section from '../components/common/Section';
import PageLink from '../components/common/PageLink';
import { useTranslation } from 'react-i18next';
import { usePageTitle } from '../hooks/usePageTitle';
import { unitsById, weaponsById } from '../data/catalogue';
import type { ArmorFacing, Unit, UnitWeapon } from '../domain/types';
import KeywordChips from '../components/keywords/KeywordChips';
import { IconLabel } from '../components/symbols/GameIcon';
import UnitImage from '../components/units/UnitImage';
import WeaponProfilesTable from '../components/weapons/WeaponProfilesTable';
import { areComparableUnits, unitComparisonCategory } from '../utils/unitComparison';
import { formatInches } from '../utils/profileFormat';
import { formatUnitKeyword } from '../utils/unitKeywords';

function armourRows(unit: Unit): Array<[string, ArmorFacing | undefined]> {
  return [
    ['front', unit.armor?.front],
    ['side', unit.armor?.side],
    ['rear', unit.armor?.rear],
    ['exposed', unit.armor?.exposed],
  ];
}

function formatResources(unit: Unit, t: ReturnType<typeof useTranslation>['t']) {
  const resources = unit.resourceCosts ? Object.entries(unit.resourceCosts) : [];
  if (resources.length === 0) return '-';
  return resources.map(([resource, cost]) => `${t(`army.resources.${resource}`)}: ${cost}`).join(', ');
}

function formatKeywords(unit: Unit, t: ReturnType<typeof useTranslation>['t']) {
  if (!unit.keywords || unit.keywords.length === 0) return '-';
  return unit.keywords.map((keyword) => formatUnitKeyword(keyword, t)).join(', ');
}

function comparisonRows(unit: Unit, t: ReturnType<typeof useTranslation>['t']): Array<[string, string | number]> {
  const rows: Array<[string, string | number]> = [
    [t('common.type'), t(`units.types.${unit.type}`)],
    [t('common.faction'), t(`factions.${unit.faction}`, unit.faction)],
    [t('common.cost'), unit.cost],
    [t('units.detail.hitPoints'), unit.hitPoints],
    [t('units.detail.toHit'), unit.toHit],
    [t('units.detail.availability'), `${unit.from}-${unit.to}`],
    [t('units.detail.resilience'), unit.resilience],
    [t('units.detail.resources'), formatResources(unit, t)],
    [t('units.detail.keywords'), formatKeywords(unit, t)],
  ];

  if ('members' in unit) rows.splice(7, 0, [t('units.detail.members'), unit.members]);
  if ('baseCount' in unit) rows.splice(8, 0, [t('units.detail.baseCount'), unit.baseCount]);
  return rows;
}

/** Values with an icon of their own. The rest have only their name. */
const ICONS = ['hitPoints', 'toHit', 'resilience', 'members', 'baseCount'] as const;

function UnitHeader({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  return (
    <Paper sx={{ height: '100%', overflow: 'hidden' }}>
      <UnitImage unit={unit} sx={{ height: { xs: 150, sm: 220 } }} />
      <Stack spacing={1.5} sx={{ p: 2 }}>
        <Typography variant="h5" component="h2">
          {unit.name}
        </Typography>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Chip label={t(`units.types.${unit.type}`)} color="secondary" />
          <Chip label={t(`factions.${unit.faction}`, unit.faction)} />
          <Chip label={`${unit.cost} ${t('units.sidebar.costUnit')}`} variant="outlined" />
          <Chip label={`${unit.from}-${unit.to}`} variant="outlined" />
        </Stack>
      </Stack>
    </Paper>
  );
}

const KeywordCell = ({ unit }: { unit: Unit }) => (unit.keywords?.length ? <KeywordChips keywords={unit.keywords} /> : '-');

function SummaryTable({ left, right }: { left: Unit; right: Unit }) {
  const { t } = useTranslation();
  const leftRows = comparisonRows(left, t);
  const rightRows = comparisonRows(right, t);
  const iconOf = (label: string) => (label === t('common.cost') ? 'cost' : ICONS.find((icon) => label === t(`units.detail.${icon}`)));
  const labels = [...new Set([...leftRows, ...rightRows].map(([label]) => label))];

  return (
    <Section title={t('units.compare.gameProfile')} icon={MilitaryTechIcon}>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('units.compare.attribute')}</TableCell>
              <TableCell>{left.name}</TableCell>
              <TableCell>{right.name}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {labels.map((label) => {
              const values = [leftRows, rightRows].map((rows) => rows.find(([rowLabel]) => rowLabel === label)?.[1] ?? '-');
              // What differs stands out.
              const isEqual = values[0] === values[1];
              const icon = iconOf(label);
              return (
                <TableRow key={label}>
                  <TableCell>{icon ? <IconLabel icon={icon}>{label}</IconLabel> : label}</TableCell>
                  {values.map((value, index) => (
                    <TableCell key={index} sx={isEqual ? { color: 'text.secondary' } : { fontWeight: 700 }}>
                      {label === t('units.detail.keywords')
                        ? <KeywordCell unit={index === 0 ? left : right} />
                        : value}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>
  );
}

function MovementTable({ left, right }: { left: Unit; right: Unit }) {
  const { t } = useTranslation();
  const speeds = ['tactical', 'cruise', 'dash'] as const;
  const terrains = ['road', 'crossCountry', 'rough'] as const;

  return (
    <Section title={t('units.detail.movement.title')} icon="movement">
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('units.detail.movement.speed')}</TableCell>
              <TableCell>{t('units.compare.terrain')}</TableCell>
              <TableCell align="right">{left.name}</TableCell>
              <TableCell align="right">{right.name}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {speeds.flatMap((speed) =>
              terrains.map((terrain) => (
                <TableRow key={`${speed}-${terrain}`}>
                  <TableCell>{t(`units.detail.movement.${speed}`)}</TableCell>
                  <TableCell>{t(`units.detail.movement.${terrain}`)}</TableCell>
                  <TableCell align="right">{formatInches(left.movement[speed][terrain])}</TableCell>
                  <TableCell align="right">{formatInches(right.movement[speed][terrain])}</TableCell>
                </TableRow>
              )),
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>
  );
}

function ArmourTable({ left, right }: { left: Unit; right: Unit }) {
  const { t } = useTranslation();
  if (!left.armor && !right.armor) return null;
  const rightRows = armourRows(right);

  return (
    <Section title={t('units.detail.armour')} icon="armour">
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t('units.detail.armourFacing')}</TableCell>
              <TableCell align="right">{left.name}</TableCell>
              <TableCell align="right">{right.name}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {armourRows(left).map(([facing, leftArmor], index) => {
              const rightArmor = rightRows[index]?.[1];
              return (
                <TableRow key={facing}>
                  <TableCell>{t(`units.detail.${facing}`)}</TableCell>
                  <TableCell align="right">{leftArmor?.value ?? '-'}</TableCell>
                  <TableCell align="right">{rightArmor?.value ?? '-'}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>
  );
}

function WeaponAssignment({ assignment }: { assignment: UnitWeapon }) {
  const { t } = useTranslation();
  const weapon = weaponsById.get(assignment.id);

  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1.25 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', mb: weapon ? 1 : 0 }}>
        <Box>
          <Typography sx={{ fontWeight: 700 }}>
            {assignment.count} x {weapon?.name ?? assignment.id}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('units.weaponMounts.' + assignment.type)}
          </Typography>
        </Box>
        {weapon?.rateOfFirePerMinute && (
          <Chip
            size="small"
            variant="outlined"
            label={`${t('weapons.rateOfFire')}: ${weapon.rateOfFirePerMinute.combat.min}-${weapon.rateOfFirePerMinute.combat.max}`}
          />
        )}
      </Stack>
      {weapon && <WeaponProfilesTable weapon={weapon} />}
    </Box>
  );
}

function UnitWeapons({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  const assignments = unit.weapons ?? [];

  return (
    <Paper sx={{ p: { xs: 2, sm: 2.5 }, height: '100%' }}>
      <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
        {unit.name}
      </Typography>
      {assignments.length === 0 ? (
        <Typography color="text.secondary">{t('units.detail.unarmed')}</Typography>
      ) : (
        <Stack spacing={1.75}>
          {assignments.map((assignment) => (
            <WeaponAssignment key={`${assignment.type}-${assignment.id}`} assignment={assignment} />
          ))}
        </Stack>
      )}
    </Paper>
  );
}

function WeaponsComparison({ left, right }: { left: Unit; right: Unit }) {
  const { t } = useTranslation();
  return (
    <Section title={t('units.detail.weapons')} icon="weapons">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
        <UnitWeapons unit={left} />
        <UnitWeapons unit={right} />
      </Box>
    </Section>
  );
}

export default function UnitComparePage() {
  const { state } = useLocation();
  const { t } = useTranslation();
  const { unitId, compareUnitId } = useParams<{ unitId: string; compareUnitId: string }>();
  const left = unitsById.get(unitId ?? '');
  const right = unitsById.get(compareUnitId ?? '');
  const isValidComparison = Boolean(left && right && areComparableUnits(left, right));
  usePageTitle(left && right && isValidComparison ? `${left.name} / ${right.name}` : undefined);

  if (!left || !right || !isValidComparison) {
    return (
      <Container maxWidth="lg">
        <Button component={PageLink} to={unitId ? `/units/${encodeURIComponent(unitId)}` : '/units'} state={state} startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
          {t('units.detail.backToCatalogue')}
        </Button>
        <Typography variant="h1">{t('units.compare.notFound')}</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Button component={PageLink} to={`/units/${encodeURIComponent(left.id)}`} state={state} startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        {t('units.detail.backToCatalogue')}
      </Button>

      <Stack spacing={3}>
        <Box>
          <Typography variant="overline" color="secondary.main">
            {t(`units.compare.categories.${unitComparisonCategory(left)}`)}
          </Typography>
          <Typography variant="h1">
            {t('units.compare.title')}
          </Typography>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr auto 1fr' }, gap: 2, alignItems: 'stretch' }}>
          <UnitHeader unit={left} />
          <Paper
            sx={{
              display: 'grid',
              placeItems: 'center',
              px: 2,
              minHeight: { xs: 56, md: 'auto' },
              color: 'secondary.light',
            }}
          >
            <CompareArrowsIcon />
          </Paper>
          <UnitHeader unit={right} />
        </Box>

        <SummaryTable left={left} right={right} />
        <MovementTable left={left} right={right} />
        <ArmourTable left={left} right={right} />
        <WeaponsComparison left={left} right={right} />
      </Stack>
    </Container>
  );
}
