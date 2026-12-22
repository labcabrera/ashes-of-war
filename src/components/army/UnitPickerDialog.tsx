/**
 * UnitPickerDialog - finds units for a free company or a slot.
 */
import {
  Box,
  Button,
  Card,
  CardActionArea,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { allUnits, weaponsById } from '../../data/catalogue';
import type { Army } from '../../domain/army/types';
import { filterUnits, sortUnits } from '../../domain/search/units';
import { UNIT_TYPES, type Unit, type UnitType } from '../../domain/types';
import { photoCardSx } from '../common/photoCard';
import NatoSymbol from '../symbols/NatoSymbol';
import UnitImage from '../units/UnitImage';

interface Props {
  army: Army;
  title: string;
  /** Units that can be chosen, besides those of the faction and year of the list. */
  fits?: (unit: Unit) => boolean;
  /** How many of a unit are already there. */
  countOf: (unitId: string) => number;
  onPick: (unitId: string) => void;
  onClose: () => void;
}

export default function UnitPickerDialog({ army, title, fits = () => true, countOf, onPick, onClose }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [type, setType] = useState<UnitType | ''>('');

  const offered = filterUnits(allUnits, {
    name: '',
    factions: army.faction ? [army.faction] : [],
    types: [],
    keywords: [],
    yearFrom: army.year,
    yearTo: army.year,
  }).filter(fits);
  const types = UNIT_TYPES.filter((option) => offered.some((unit) => unit.type === option));
  const units = sortUnits(
    filterUnits(offered, { name, factions: [], types: type ? [type] : [], keywords: [] }),
    { key: 'name', descending: false },
    weaponsById,
  );

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ position: 'sticky', top: 0, zIndex: 1, py: 1, alignItems: { sm: 'center' }, bgcolor: 'background.paper' }}
        >
          <TextField
            autoFocus
            size="small"
            type="search"
            label={t('units.sidebar.search')}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <TextField
            select
            size="small"
            label={t('units.sidebar.unitType')}
            value={type}
            onChange={(event) => setType(event.target.value as UnitType | '')}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">{t('common.all')}</MenuItem>
            {types.map((option) => (
              <MenuItem key={option} value={option}>
                {t(`units.types.${option}`)}
              </MenuItem>
            ))}
          </TextField>
          {army.year && (
            <Typography variant="body2" color="text.secondary">
              {t('army.units.inYear', { year: army.year })}
            </Typography>
          )}
        </Stack>

        {units.length === 0 && (
          <Typography color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>
            {t(offered.length > 0 ? 'units.noResults' : 'army.units.noneOffered', { year: army.year ?? '' })}
          </Typography>
        )}
        <Box
          sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 210px), 1fr))', gap: 1.5, pt: 0.5 }}
        >
          {units.map((unit) => {
            const count = countOf(unit.id);
            return (
              <Card key={unit.id} sx={{ ...photoCardSx, ...(count > 0 && { borderColor: 'secondary.main' }) }}>
                <CardActionArea
                  onClick={() => onPick(unit.id)}
                  aria-label={t('army.units.addNamed', { name: unit.name })}
                  sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
                >
                  <Box sx={{ position: 'relative', overflow: 'hidden', height: 130 }}>
                    <UnitImage unit={unit} sx={{ height: '100%' }} />
                    <Chip
                      size="small"
                      color="secondary"
                      label={`${unit.cost} ${t('units.sidebar.costUnit')}`}
                      sx={{ position: 'absolute', top: 6, right: 6, fontWeight: 700 }}
                    />
                    {count > 0 && (
                      <Chip
                        size="small"
                        color="success"
                        icon={<CheckIcon />}
                        label={t('army.units.inElement', { count })}
                        sx={{ position: 'absolute', top: 6, left: 6 }}
                      />
                    )}
                  </Box>
                  <Stack direction="row" spacing={1} sx={{ flex: 1, p: 1.25, alignItems: 'center' }}>
                    <NatoSymbol symbol={unit.roles?.[0] ?? unit.type} width={36} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.25 }}>
                        {unit.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {t(`units.types.${unit.type}`)} · {unit.from}–{unit.to}
                      </Typography>
                    </Box>
                  </Stack>
                </CardActionArea>
              </Card>
            );
          })}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
