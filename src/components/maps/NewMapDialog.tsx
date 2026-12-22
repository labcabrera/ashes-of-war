/**
 * NewMapDialog - name and size of a new map.
 */
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { createMap, DEFAULT_SIZE } from '../../domain/map/edit';
import { LIMITS, type BattleMap } from '../../domain/map/types';

export default function NewMapDialog({ onCreate, onClose }: { onCreate: (map: BattleMap) => void; onClose: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(() => t('maps.defaultName'));
  const [width, setWidth] = useState(String(DEFAULT_SIZE.width));
  const [height, setHeight] = useState(String(DEFAULT_SIZE.height));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onCreate(createMap({ name, width: Number(width), height: Number(height) }));
  };
  const side = (label: string, value: string, onChange: (value: string) => void) => (
    <TextField
      label={label}
      type="number"
      required
      fullWidth
      value={value}
      onChange={(event) => onChange(event.target.value)}
      slotProps={{ htmlInput: { ...LIMITS.side, step: 1 } }}
    />
  );
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="new-map-title">
      <form onSubmit={submit}>
        <DialogTitle id="new-map-title">{t('maps.new')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label={t('maps.name')}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              slotProps={{ htmlInput: { maxLength: LIMITS.name, pattern: '.*\\S.*' } }}
            />
            <Stack direction="row" spacing={2}>
              {side(t('maps.width'), width, setWidth)}
              {side(t('maps.height'), height, setHeight)}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained">{t('maps.create')}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
