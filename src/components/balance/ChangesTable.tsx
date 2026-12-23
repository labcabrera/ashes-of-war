/**
 * ChangesTable - values that differ between two catalogues, filtered by faction and type.
 */
import {
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EntryChange } from '../../domain/ruleset/compare';
import { formatModifier } from '../../utils/profileFormat';

interface Props {
  kind: 'units' | 'weapons';
  changes: EntryChange[];
}

export default function ChangesTable({ kind, changes }: Props) {
  const { t } = useTranslation();
  const [faction, setFaction] = useState('');
  const [type, setType] = useState('');
  const factions = [...new Set(changes.map((change) => change.faction))].sort();
  const types = [...new Set(changes.map((change) => change.type))].sort();
  // A selected value may disappear when the draft changes; then it no longer filters.
  const activeFaction = factions.find((value) => value === faction) ?? '';
  const activeType = types.find((value) => value === type) ?? '';
  const visible = changes.filter(
    (change) => (!activeFaction || change.faction === activeFaction) && (!activeType || change.type === activeType),
  );

  function fieldLabel(field: string): string {
    const parts = field.split('.');
    if (kind === 'weapons' && parts[1] === 'damage') return t('balance.change.damage', { profile: parts[0] });
    if (kind === 'weapons') return t('balance.change.penetration', { profile: parts[0], part: t(`balance.change.${parts[2]}`) });
    if (parts[0] === 'movement') return `${t(`units.detail.movement.${parts[1]}`)}: ${t(`units.detail.movement.${parts[2]}`)}`;
    if (parts[0] === 'armour') return `${t('balance.groups.armour')}: ${t(`units.detail.${parts[1]}`)}`;
    return field === 'cost' ? t('common.cost') : t(`units.detail.${field}`);
  }

  if (changes.length === 0) {
    return <Typography color="text.secondary">{t(`balance.noChanges.${kind}`)}</Typography>;
  }

  return (
    <>
      <Stack direction="row" spacing={2} useFlexGap sx={{ mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          select
          size="small"
          label={t('common.faction')}
          value={activeFaction}
          onChange={(event) => setFaction(event.target.value)}
          sx={{ minWidth: 170 }}
        >
          <MenuItem value="">{t('units.sidebar.allFactions')}</MenuItem>
          {factions.map((value) => (
            <MenuItem key={value} value={value}>{t(`factions.${value}`)}</MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label={t('common.type')}
          value={activeType}
          onChange={(event) => setType(event.target.value)}
          sx={{ minWidth: 170 }}
        >
          <MenuItem value="">{t('units.sidebar.allTypes')}</MenuItem>
          {types.map((value) => (
            <MenuItem key={value} value={value}>{t(`${kind}.types.${value}`)}</MenuItem>
          ))}
        </TextField>
        <Typography color="text.secondary">{t(`balance.changed.${kind}`, { count: visible.length })}</Typography>
      </Stack>
      <TableContainer component={Paper} sx={{ maxHeight: 640 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>{t('common.name')}</TableCell>
              <TableCell>{t('balance.change.value')}</TableCell>
              <TableCell align="right">{t('balance.change.published')}</TableCell>
              <TableCell align="right">{t('balance.change.draft')}</TableCell>
              <TableCell align="right">{t('balance.change.difference')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.flatMap(({ id, name, fields }) =>
              fields.map(({ field, before, after }, index) => (
                <TableRow key={`${id}-${field}`}>
                  <TableCell sx={{ fontWeight: 700 }}>{index === 0 ? name : ''}</TableCell>
                  <TableCell>{fieldLabel(field)}</TableCell>
                  <TableCell align="right">{before ?? '-'}</TableCell>
                  <TableCell align="right">{after ?? '-'}</TableCell>
                  <TableCell align="right">
                    {typeof before === 'number' && typeof after === 'number' ? formatModifier(after - before) : '-'}
                  </TableCell>
                </TableRow>
              )),
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
}
