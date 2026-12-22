/**
 * UnitPickerDialog - finds units for a free company or a slot.
 */
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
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
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { allUnits, weaponsById } from '../../data/catalogue';
import type { Army } from '../../domain/army/types';
import { filterUnits, sortUnits } from '../../domain/search/units';
import { UNIT_TYPES, type Unit, type UnitType } from '../../domain/types';
import { factionFlagUrl, unitImageUrl } from '../../utils/images';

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

function UnitImage({ unit }: { unit: Unit }) {
  const flagUrl = factionFlagUrl(unit.faction);
  const [image, setImage] = useState(unit.imageUrl ?? unitImageUrl(unit.faction, unit.id));
  const isFlag = image === flagUrl;

  return (
    <CardMedia
      component="img"
      height={110}
      image={image}
      alt=""
      loading="lazy"
      onError={() => setImage(flagUrl)}
      sx={{ objectFit: isFlag ? 'contain' : 'cover', p: isFlag ? 2 : 0, bgcolor: 'background.default' }}
    />
  );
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
          sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: 1.5 }}
        >
          {units.map((unit) => {
            const count = countOf(unit.id);
            return (
              <Card key={unit.id} variant="outlined" sx={{ borderColor: count > 0 ? 'secondary.main' : undefined }}>
                <CardActionArea
                  onClick={() => onPick(unit.id)}
                  aria-label={t('army.units.addNamed', { name: unit.name })}
                  sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
                >
                  <UnitImage unit={unit} />
                  <CardContent sx={{ flex: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      {unit.name}
                    </Typography>
                    <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 1, flexWrap: 'wrap' }}>
                      <Chip size="small" label={t(`units.types.${unit.type}`)} />
                      <Chip size="small" color="secondary" label={`${unit.cost} ${t('army.budget.points')}`} />
                      {count > 0 && (
                        <Chip size="small" color="success" label={t('army.units.inElement', { count })} />
                      )}
                    </Stack>
                  </CardContent>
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
