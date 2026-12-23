/**
 * ReservePanel - units that a side has not deployed yet. They are dragged to the table, or chosen to place them there.
 */
import { Box, Button, Paper, Typography, useTheme } from '@mui/material';
import type { PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import { profileOf } from '../../domain/battle/field';
import { isWaiting } from '../../domain/battle/force';
import { enemyOf } from '../../domain/battle/orders';
import type { Battle, Side } from '../../domain/battle/types';
import { sideName, unitName } from '../../utils/battleText';
import NatoSymbol from '../symbols/NatoSymbol';

interface Props {
  battle: Battle;
  selectedId?: string;
  onSelect: (id: string) => void;
  /** The pointer goes on being followed out of the panel. */
  onDragStart: (id: string, event: PointerEvent) => void;
  onDragMove: (event: PointerEvent) => void;
  onDragEnd: (event: PointerEvent) => void;
  onDragCancel: () => void;
  onAuto: () => void;
  onAll: () => void;
}

export default function ReservePanel({ battle, selectedId, onSelect, onDragStart, onDragMove, onDragEnd, onDragCancel, onAuto, onAll }: Props) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const waitingOf = (side: Side) => battle.units.filter((unit) => unit.side === side && isWaiting(unit));
  const units = waitingOf(battle.active);
  const other = enemyOf(battle.active);
  return (
    <Paper component="section" aria-label={t('battle.deploy.available')} sx={{ p: 2 }}>
      <Typography variant="h5" component="h2">{t('battle.deploy.available')}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {t('battle.deploy.left', { count: units.length, other: sideName(battle, other, t), otherCount: waitingOf(other).length })}
      </Typography>
      <Box sx={{ display: 'grid', gap: 0.75, maxHeight: 300, overflowY: 'auto', p: 0.5, mx: -0.5 }}>
        {units.map((unit) => (
          <Box
            key={unit.id}
            component="button"
            type="button"
            aria-pressed={unit.id === selectedId}
            onClick={() => onSelect(unit.id)}
            onPointerDown={(event: PointerEvent) => onDragStart(unit.id, event)}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragCancel}
            sx={{
              display: 'flex', alignItems: 'center', gap: 1.25, p: 1, font: 'inherit', fontWeight: 600, textAlign: 'left', color: 'text.primary',
              bgcolor: unit.id === selectedId ? colours.raised : colours.ground,
              border: `1px solid ${unit.id === selectedId ? colours.sand : colours.edge}`,
              cursor: 'grab', userSelect: 'none',
              // The table is beside the list: a finger scrolls it up and down, and drags sideways.
              touchAction: 'pan-y',
            }}
          >
            <NatoSymbol symbol={profileOf(unit, battleRules).type} width={34} />
            <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{unitName(unit)}</Box>
          </Box>
        ))}
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
        <Button variant="outlined" size="small" disabled={units.length === 0} onClick={onAuto}>{t('battle.deploy.auto')}</Button>
        <Button size="small" onClick={onAll}>{t('battle.deploy.all')}</Button>
      </Box>
    </Paper>
  );
}
