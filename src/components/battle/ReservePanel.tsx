/**
 * ReservePanel - units that a side has not deployed yet, beside the table. Those of the side that deploys are dragged to it,
 * or chosen to place them there.
 */
import { Box, Button, Paper, Typography, useTheme } from '@mui/material';
import type { PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import { profileOf } from '../../domain/battle/field';
import { isWaiting } from '../../domain/battle/force';
import type { Battle, Side } from '../../domain/battle/types';
import { sideName, unitName } from '../../utils/battleText';
import UnitImage from '../units/UnitImage';

interface Props {
  battle: Battle;
  side: Side;
  /** Its units are placed by the computer. */
  isComputer: boolean;
  /** The other side is of the computer, which places its own units. */
  isAgainstComputer: boolean;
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

export default function ReservePanel({ battle, side, isComputer, isAgainstComputer, selectedId, onSelect, onDragStart, onDragMove, onDragEnd, onDragCancel, onAuto, onAll }: Props) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const units = battle.units.filter((unit) => unit.side === side && isWaiting(unit));
  const isActive = side === battle.active;
  const canPlace = isActive && !isComputer;
  const name = sideName(battle, side, t);
  return (
    <Paper component="section" aria-label={`${t('battle.deploy.available')}. ${name}`} sx={{ p: 1, display: 'flex', flexDirection: 'column', borderTop: `3px solid ${isActive ? colours.sand : colours.edge}` }}>
      <Typography variant="h6" component="h2" sx={{ overflowWrap: 'anywhere', lineHeight: 1.2 }}>{name}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {t(isActive ? 'battle.deploy.now' : 'battle.deploy.waiting')}. {t('battle.deploy.remaining', { count: units.length })}
      </Typography>
      {canPlace && (
        <Box sx={{ display: 'grid', gap: 0.5, mb: 1 }}>
          <Button variant="outlined" size="small" disabled={units.length === 0} onClick={onAuto}>{t('battle.deploy.auto')}</Button>
          <Button size="small" onClick={onAll}>{t(isAgainstComputer ? 'battle.deploy.allOwn' : 'battle.deploy.all')}</Button>
        </Box>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(98px, 1fr))', gap: 0.75, minHeight: 0, overflowY: 'auto', p: 0.5, m: -0.5 }}>
        {units.map((unit) => (
          <Box
            key={unit.id}
            component="button"
            type="button"
            disabled={!canPlace}
            aria-pressed={unit.id === selectedId}
            onClick={() => onSelect(unit.id)}
            onPointerDown={(event: PointerEvent) => onDragStart(unit.id, event)}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragCancel}
            sx={{
              display: 'flex', flexDirection: 'column', p: 0, font: 'inherit', textAlign: 'left', color: 'text.primary',
              bgcolor: unit.id === selectedId ? colours.raised : colours.ground,
              border: `1px solid ${unit.id === selectedId ? colours.sand : colours.edge}`,
              outline: unit.id === selectedId ? `1px solid ${colours.sand}` : undefined,
              cursor: canPlace ? 'grab' : 'default', opacity: isActive ? 1 : 0.55, userSelect: 'none',
              // The table is beside the list: a finger scrolls it up and down, and drags sideways.
              touchAction: 'pan-y',
              // The browser would drag the photograph itself.
              '& img': { pointerEvents: 'none' },
              '&:focus-visible': { outline: '3px solid', outlineColor: 'info.main' },
            }}
          >
            <UnitImage unit={profileOf(unit, battleRules)} sx={{ aspectRatio: '3 / 2' }} />
            <Box component="span" sx={{ p: 0.5, fontSize: '0.8rem', fontWeight: 600, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{unitName(unit)}</Box>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}
