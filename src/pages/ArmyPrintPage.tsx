/**
 * ArmyPrintPage - an army list on paper: structure, points, resources and unit profiles. It is
 * outside the application layout, and its two buttons are not printed.
 */
import {
  Box,
  Button,
  createTheme,
  CssBaseline,
  GlobalStyles,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  ThemeProvider,
  Typography,
} from '@mui/material';
import type { ReactNode } from 'react';
import PageLink from '../components/common/PageLink';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import WeaponProfilesTable from '../components/weapons/WeaponProfilesTable';
import { companyName, positionName, slotAnchor, unitName } from '../components/army/companyText';
import { companiesById, ruleset, unitsById, weaponsById } from '../data/catalogue';
import { armyBudget } from '../domain/army/budget';
import { companyStructure, type StructureItem } from '../domain/army/company';
import type { Army, ArmyNode } from '../domain/army/types';
import { PACES, TERRAINS } from '../domain/schema/values';
import type { Unit } from '../domain/types';
import { useArmyList } from '../hooks/useArmyList';
import { usePageTitle } from '../hooks/usePageTitle';
import { formatUnitKeyword } from '../utils/unitKeywords';

const paper = createTheme({
  palette: { mode: 'light', background: { default: '#fff', paper: '#fff' } },
  typography: { fontSize: 12 },
});

function UnitLine({ node }: { node: ArmyNode }) {
  const { t } = useTranslation();
  const unit = unitsById.get(node.unitId ?? '');
  const quantity = node.quantity ?? 1;
  const isRenamed = unit && node.label && node.label !== unit.name;
  return (
    <>
      {quantity} x {unitName(node, t)}
      {isRenamed && ` (${unit.name})`}
      {unit && ` - ${unit.cost * quantity} ${t('units.sidebar.costUnit')}`}
    </>
  );
}

const listSx = { my: 0.5, pl: 3 };

/** Groups and slots of a company. Of the empty ones, only those that are mandatory. */
function PrintedStructure({ items, typeId }: { items: StructureItem[]; typeId: string }): ReactNode {
  const { t } = useTranslation();
  return (
    <Box component="ul" sx={listSx}>
      {items.map((item) => {
        if (item.kind === 'vacancy') return null;
        const name = positionName(typeId, item, t);
        if (item.kind === 'group') {
          return (
            <li key={item.node.id}>
              <strong>{name}</strong>
              <PrintedStructure items={item.children} typeId={typeId} />
            </li>
          );
        }
        if (!item.node && !item.mandatory) return null;
        return (
          <li key={slotAnchor(item)}>
            {name}: {item.node ? <UnitLine node={item.node} /> : <strong>{t('army.problems.missing')}</strong>}
          </li>
        );
      })}
    </Box>
  );
}

function PrintedCompany({ army, company }: { army: Army; company: ArmyNode }) {
  const { t } = useTranslation();
  const type = companiesById.get(company.companyTypeId ?? '');
  return (
    <Box component="section" sx={{ mt: 1 }}>
      {army.mode === 'companies' && <strong>{companyName(company, t)}</strong>}
      {type ? (
        <PrintedStructure items={companyStructure(army, company.id, type, unitsById)} typeId={type.id} />
      ) : (
        <Box component="ul" sx={listSx}>
          {army.nodes.filter(({ parentId }) => parentId === company.id).map((node) => (
            <li key={node.id}><UnitLine node={node} /></li>
          ))}
        </Box>
      )}
    </Box>
  );
}

function UnitProfile({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  const threshold = (value: number) => (value ? `${value}+` : '-');
  const values: Array<[string, ReactNode]> = [
    [t('common.cost'), unit.cost],
    [t('units.detail.hitPoints'), unit.hitPoints],
    [t('units.detail.toHit'), unit.toHit],
    [t('units.detail.resilience'), threshold(unit.resilience)],
    [t('units.detail.recover'), threshold(unit.recover)],
    [t('units.detail.morale'), threshold(unit.morale)],
    ...PACES.map((pace): [string, ReactNode] => [
      t(`units.detail.movement.${pace}`),
      TERRAINS.map((terrain) => unit.movement[pace][terrain]).join('/'),
    ]),
  ];
  if (unit.armor) {
    const { front, side, rear, exposed } = unit.armor;
    values.push([t('units.detail.armour'), [front, side, rear, exposed].map(({ value }) => value).join('/')]);
  }

  return (
    <Box component="section" aria-label={unit.name} sx={{ mb: 3, breakInside: 'avoid' }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
        {unit.name}
      </Typography>
      <Table size="small" sx={{ mb: 1 }}>
        <TableHead>
          <TableRow>
            {values.map(([label]) => (
              <TableCell key={label}>{label}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            {values.map(([label, value]) => (
              <TableCell key={label}>{value}</TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
      {unit.keywords && unit.keywords.length > 0 && (
        <Typography variant="body2" sx={{ mb: 1 }}>
          {t('units.detail.keywords')}: {unit.keywords.map((keyword) => formatUnitKeyword(keyword, t)).join(', ')}
        </Typography>
      )}
      {unit.weapons && unit.weapons.length > 0 && (
        <WeaponProfilesTable
          label={`${t('units.table.equippedWeapons')}: ${unit.name}`}
          assignments={unit.weapons.map((assignment) => ({ ...assignment, weapon: weaponsById.get(assignment.id) }))}
        />
      )}
    </Box>
  );
}

function PrintedArmy({ army }: { army: Army }) {
  const { t } = useTranslation();
  usePageTitle(army.name);
  const { totalPoints, spentPoints, resources } = armyBudget(army, unitsById, ruleset);
  const units = [...new Set(army.nodes.map(({ unitId }) => unitId))].flatMap((id) => unitsById.get(id ?? '') ?? []);

  return (
    <>
      <Typography variant="h5" component="h1">
        {army.name}
      </Typography>
      <Typography>
        {[army.player, army.faction && t(`factions.${army.faction}`), army.year].filter(Boolean).join(', ')}
      </Typography>
      <Typography>
        {[
          `${t('army.budget.points')}: ${spentPoints}/${totalPoints}`,
          ...resources.map(({ key, spent, max }) => `${t(`army.resources.${key}`)}: ${spent}/${max}`),
        ].join(' · ')}
      </Typography>
      {army.nodes.filter(({ kind }) => kind === 'company').map((company) => (
        <PrintedCompany key={company.id} army={army} company={company} />
      ))}
      {units.length > 0 && (
        <>
          <Typography variant="h6" component="h2" sx={{ mt: 3, mb: 1 }}>
            {t('army.print.profiles')}
          </Typography>
          {units.map((unit) => (
            <UnitProfile key={unit.id} unit={unit} />
          ))}
        </>
      )}
    </>
  );
}

export default function ArmyPrintPage() {
  const { t } = useTranslation();
  const { armyId = '' } = useParams();
  const { armies } = useArmyList();
  const army = armies.find(({ id }) => id === armyId);

  return (
    <ThemeProvider theme={paper}>
      <CssBaseline />
      <GlobalStyles styles={{ body: { background: '#fff !important' } }} />
      <Box
        component="main"
        sx={{
          p: 3,
          maxWidth: 1100,
          mx: 'auto',
          '& .MuiTableCell-root': { px: 0.75, py: 0.25, minWidth: '0 !important' },
          '& .MuiTable-root': { minWidth: '0 !important' },
          '@media print': { p: 0, '& .MuiTableContainer-root': { overflow: 'visible' } },
        }}
      >
        <Stack direction="row" spacing={1} sx={{ mb: 3, '@media print': { display: 'none' } }}>
          <Button component={PageLink} to={army ? `/army-builder?army=${army.id}` : '/army-builder'}>
            {t('army.print.back')}
          </Button>
          {army && (
            <Button variant="contained" onClick={() => window.print()}>
              {t('army.print.print')}
            </Button>
          )}
        </Stack>
        {army ? <PrintedArmy army={army} /> : <Typography>{t('army.print.notFound')}</Typography>}
      </Box>
    </ThemeProvider>
  );
}
