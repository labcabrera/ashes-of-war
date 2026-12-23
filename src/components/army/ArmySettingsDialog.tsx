/**
 * ArmySettingsDialog - name, player, points, year and, for a new list, faction and mode.
 */
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel, FormLabel, MenuItem, Radio, RadioGroup, Stack, TextField, Typography } from '@mui/material';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { allUnits } from '../../data/catalogue';
import { DEFAULT_POINT_BUDGET } from '../../domain/army/budget';
import type { ArmySettings } from '../../domain/army/edit';
import type { Army, ArmyMode } from '../../domain/army/types';
import type { FactionId } from '../../domain/types';
import FactionSelect from '../factions/FactionSelect';

interface Props {
  /** The list to change, or none to create one. */
  army?: Army;
  onSave: (settings: ArmySettings, faction: FactionId, mode: ArmyMode) => void;
  onClose: () => void;
}

const factionIds = [...new Set(allUnits.map((unit) => unit.faction))];
const FIRST_YEAR = 1939;
const years = Array.from({ length: 1945 - FIRST_YEAR + 1 }, (_, index) => FIRST_YEAR + index);

export default function ArmySettingsDialog({ army, onSave, onClose }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState(army?.name ?? '');
  const [player, setPlayer] = useState(army?.player ?? '');
  const [faction, setFaction] = useState<FactionId>(army?.faction ?? factionIds[0] ?? 'german');
  const [points, setPoints] = useState(String(army?.pointBudget ?? DEFAULT_POINT_BUDGET));
  const [year, setYear] = useState(army?.year);
  const [mode, setMode] = useState<ArmyMode>('companies');
  const isValid = name.trim() !== '' && Number(points) >= 1;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isValid) onSave({ name: name.trim(), player: player.trim(), pointBudget: Number(points), year }, faction, mode);
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle>{t(army ? 'army.settings.edit' : 'army.save.new')}</DialogTitle>
        <DialogContent>
          <Stack sx={{ mt: 1, gap: 2 }}>
            <TextField
              autoFocus
              size="small"
              label={t('army.save.name')}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <TextField
              size="small"
              label={t('army.save.player')}
              value={player}
              onChange={(event) => setPlayer(event.target.value)}
            />
            {!army && (
              <FormControl>
                <FormLabel id="army-mode">{t('army.mode.label')}</FormLabel>
                <RadioGroup
                  aria-labelledby="army-mode"
                  value={mode}
                  onChange={(event) => setMode(event.target.value as ArmyMode)}
                >
                  {(['companies', 'free'] as const).map((option) => (
                    <FormControlLabel
                      key={option}
                      value={option}
                      control={<Radio size="small" />}
                      label={
                        <>
                          {t(`army.mode.${option}`)}
                          <Typography variant="caption" component="div" color="text.secondary">
                            {t(`army.mode.${option}Description`)}
                          </Typography>
                        </>
                      }
                    />
                  ))}
                </RadioGroup>
              </FormControl>
            )}
            {!army && (
              <FactionSelect
                value={faction}
                onChange={(value) => value && setFaction(value)}
                label={t('army.faction.label')}
                allowedFactionIds={factionIds}
                minWidth={0}
              />
            )}
            <TextField
              size="small"
              type="number"
              label={t('army.budget.points')}
              value={points}
              onChange={(event) => setPoints(event.target.value)}
              slotProps={{ htmlInput: { min: 1 } }}
            />
            <TextField
              select
              size="small"
              label={t('army.year.label')}
              value={year ?? ''}
              onChange={(event) => setYear(Number(event.target.value) || undefined)}
              slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
            >
              <MenuItem value="">{t('army.year.any')}</MenuItem>
              {/* A year from an imported list may be outside the usual ones. */}
              {(year && !years.includes(year) ? [year, ...years] : years).map((value) => (
                <MenuItem key={value} value={value}>
                  {value}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={!isValid}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
