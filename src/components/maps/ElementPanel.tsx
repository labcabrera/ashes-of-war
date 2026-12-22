/**
 * ElementPanel - numbers, effects and order of the chosen element.
 */
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { Alert, Box, Button, FormControlLabel, IconButton, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { terrainRules } from '../../data/maps';
import * as edit from '../../domain/map/edit';
import { effectsOf } from '../../domain/map/geometry';
import { COVERS, isLine, LIMITS, MOVEMENT_CLASSES, type BattleMap, type MapElement, type TerrainEffects } from '../../domain/map/types';
import NumberField from './NumberField';

interface Props {
  map: BattleMap;
  element: MapElement;
  name: string;
  onChange: (map: BattleMap) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const grid = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 } as const;

export default function ElementPanel({ map, element, name, onChange, onDuplicate, onDelete }: Props) {
  const { t } = useTranslation();
  const { id } = element;
  const effects = effectsOf(element, terrainRules);
  const setEffects = (changes: Partial<TerrainEffects> | undefined) => onChange(edit.setEffects(map, id, changes, terrainRules));
  const field = (key: 'x' | 'y' | 'width' | 'height' | 'angle', label: string, value: number) => (
    <NumberField key={key} label={t(`maps.editor.${label}`)} value={value} onChange={(next) => onChange(edit.updateElement(map, id, { [key]: next }))} />
  );
  const choice = <T extends string>(label: string, value: T, options: readonly T[], texts: string, apply: (value: T) => void) => (
    <TextField select size="small" label={t(label)} value={value} onChange={(event) => apply(event.target.value as T)}>
      {options.map((option) => <MenuItem key={option} value={option}>{t(`${texts}.${option}`)}</MenuItem>)}
    </TextField>
  );

  return (
    <Stack spacing={2}>
      <Typography variant="h5" component="h2">{name}</Typography>
      {isLine(element) ? (
        <>
          {field('width', 'elementWidth', element.width)}
          {element.points.map((point, index) => {
            const number = index + 1;
            const isLast = index === element.points.length - 1;
            return (
              <Box key={index} role="group" aria-label={t('maps.editor.point', { number })}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ flexGrow: 1 }}>{t('maps.editor.point', { number })}</Typography>
                  <IconButton
                    size="small"
                    aria-label={t('maps.editor.addPoint', { number })}
                    disabled={isLast || element.points.length >= LIMITS.points}
                    onClick={() => onChange(edit.addPoint(map, id, index))}
                  >
                    <AddIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    aria-label={t('maps.editor.deletePoint', { number })}
                    disabled={element.points.length <= 2}
                    onClick={() => onChange(edit.deletePoint(map, id, index))}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Box>
                <Box sx={grid}>
                  <NumberField label={t('maps.editor.x')} value={point.x} onChange={(x) => onChange(edit.movePoint(map, id, index, { ...point, x }))} />
                  <NumberField label={t('maps.editor.y')} value={point.y} onChange={(y) => onChange(edit.movePoint(map, id, index, { ...point, y }))} />
                </Box>
              </Box>
            );
          })}
        </>
      ) : (
        <Box sx={grid}>
          {field('x', 'x', element.x)}
          {field('y', 'y', element.y)}
          {field('width', 'elementWidth', element.width)}
          {field('height', 'elementHeight', element.height)}
          {field('angle', 'angle', element.angle)}
        </Box>
      )}

      {choice('maps.editor.movementLabel', effects.movement, MOVEMENT_CLASSES, 'maps.movement', (movement) => setEffects({ movement }))}
      {choice('maps.editor.coverLabel', effects.cover, COVERS, 'maps.cover', (cover) => setEffects({ cover }))}
      <FormControlLabel
        control={<Switch checked={effects.blocksSight} onChange={(event) => setEffects({ blocksSight: event.target.checked })} />}
        label={t('maps.editor.blocksSight')}
      />
      {element.effects && (
        <Alert severity="info">
          {t('maps.editor.changedEffects')}
          <Button size="small" onClick={() => setEffects(undefined)}>{t('maps.editor.resetEffects')}</Button>
        </Alert>
      )}

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
        {(['front', 'forward', 'backward', 'back'] as const).map((to) => (
          <Button key={to} size="small" color="inherit" onClick={() => onChange(edit.reorderElement(map, id, to))}>
            {t(`maps.editor.${to === 'back' ? 'backOrder' : to}`)}
          </Button>
        ))}
      </Box>
      <Stack direction="row" spacing={1}>
        <Button size="small" variant="outlined" onClick={onDuplicate}>{t('maps.editor.duplicate')}</Button>
        <Button size="small" variant="outlined" color="error" onClick={onDelete}>{t('maps.delete')}</Button>
      </Stack>
    </Stack>
  );
}
