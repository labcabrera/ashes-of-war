/**
 * UnitPanel - floats over the table while a unit is chosen, with its state and its orders. It never blocks the table: it is placed
 * where it hides less, and can be moved out of the way.
 */
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Box, Button, IconButton, Link, Paper, Typography, useTheme } from '@mui/material';
import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import { profileOf } from '../../domain/battle/field';
import type { Battle, BattleUnit } from '../../domain/battle/types';
import { conditionTexts, unitName } from '../../utils/battleText';
import NatoSymbol from '../symbols/NatoSymbol';
import UnitBars from './UnitBars';
import UnitRules from './UnitRules';

export type Corner = { top?: number; bottom?: number; left?: number; right?: number };
export const PANEL_WIDTH = 330;

/** Name, bars, and what else happens to a unit. */
export function UnitState({ battle, unit }: { battle: Battle; unit: BattleUnit }) {
  const { t } = useTranslation();
  const texts = conditionTexts(unit, battle, t);
  return (
    <Box>
      {unit.status === 'ready' && <UnitBars unit={unit} />}
      {texts.length > 0 && <Typography variant="body2" sx={{ mt: 0.75 }}>{texts.join('. ')}</Typography>}
    </Box>
  );
}

interface Props {
  battle: Battle;
  unit: BattleUnit;
  label: string;
  /** Where it hides less, for its size. */
  placeFor: (size: { width: number; height: number }) => Corner;
  /** What is open at the other side of the table must not be under the panel, nor over it. */
  isBesideDrawer: boolean;
  /** Something is being dragged on the table, which has to be seen. */
  isFaded: boolean;
  isProfileOpen: boolean;
  onProfile: (isOpen: boolean) => void;
  /** A decision that cannot be left has no way to close it. */
  onClose?: () => void;
  /** The orders of the unit. */
  children?: ReactNode;
  /** Always seen, under the rest. */
  footer?: ReactNode;
}

export default function UnitPanel({ battle, unit, label, placeFor, isBesideDrawer, isFaded, isProfileOpen, onProfile, onClose, children, footer }: Props) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const frame = useRef<HTMLDivElement>(null);
  const hasPlace = useRef(false);
  const grip = useRef<{ x: number; y: number }>(undefined);
  const [place, setPlace] = useState<Corner>({ top: 8, right: 8 });
  const profile = profileOf(unit, battleRules);

  // It does not jump while the same unit is chosen, unless something is opened where it is.
  useLayoutEffect(() => {
    const { offsetWidth: width, offsetHeight: height } = frame.current!;
    if (hasPlace.current && !isBesideDrawer) return;
    hasPlace.current = true;
    setPlace(placeFor({ width, height }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBesideDrawer]);

  function handleDown(event: PointerEvent) {
    if (event.button !== 0 || (event.target as Element).closest('button')) return;
    const box = frame.current!.getBoundingClientRect();
    grip.current = { x: event.clientX - box.left, y: event.clientY - box.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleMove(event: PointerEvent) {
    const element = frame.current;
    if (!grip.current || !element?.offsetParent) return;
    const parent = element.offsetParent.getBoundingClientRect();
    const within = (value: number, room: number) => Math.max(0, Math.min(room, value));
    setPlace({
      left: within(event.clientX - grip.current.x - parent.left, parent.width - element.offsetWidth),
      top: within(event.clientY - grip.current.y - parent.top, parent.height - element.offsetHeight),
    });
  }

  const release = () => {
    grip.current = undefined;
  };

  return (
    <Paper
      ref={frame}
      role="dialog"
      aria-label={label}
      elevation={8}
      sx={{
        position: 'absolute', zIndex: 3, width: PANEL_WIDTH, maxHeight: `calc(100% - ${(place.top ?? place.bottom ?? 0) + 8}px)`, ...place,
        display: 'flex', flexDirection: 'column', border: `1px solid ${colours.edge}`, bgcolor: colours.panel,
        ...(isFaded && { opacity: 0.25, pointerEvents: 'none' }),
      }}
    >
      <Box
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={release}
        onPointerCancel={release}
        sx={{
          display: 'flex', alignItems: 'center', gap: 1, pl: 1.5, py: 0.5, minHeight: 44, borderBottom: 1, borderColor: 'divider',
          borderTop: `3px ${unit.side === 0 ? 'solid' : 'double'}`, borderTopColor: unit.side === 0 ? 'info.main' : 'warning.main',
          cursor: 'move', touchAction: 'none', userSelect: 'none',
        }}
      >
        <NatoSymbol symbol={profile.type} width={30} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" component="h2" sx={{ lineHeight: 1.15, overflowWrap: 'anywhere' }}>{unitName(unit)}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.2 }}>{t(`battle.side.${unit.side}`)}</Typography>
        </Box>
        {onClose && <IconButton size="small" aria-label={t('common.close')} onClick={onClose}><CloseIcon /></IconButton>}
      </Box>

      <Box sx={{ p: 1.5, display: 'grid', gap: 1.5, overflowY: 'auto', gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <UnitState battle={battle} unit={unit} />
        {children}
        <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 0.5 }}>
          <Button
            fullWidth
            size="small"
            color="inherit"
            aria-expanded={isProfileOpen}
            endIcon={<ExpandMoreIcon sx={{ transform: isProfileOpen ? 'rotate(180deg)' : undefined }} />}
            onClick={() => onProfile(!isProfileOpen)}
            sx={{ justifyContent: 'space-between' }}
          >
            {t('units.detail.gameProfile')}
          </Button>
          {isProfileOpen && (
            <>
              <UnitRules unit={profile} />
              {/* In another tab, so that the path or the target being chosen are not lost. */}
              <Link href={`/units/${encodeURIComponent(unit.unitId)}`} target="_blank" rel="noreferrer" variant="body2" aria-label={t('battle.units.profileNewTab', { name: unitName(unit) })}>
                {t('battle.units.profile')}
              </Link>
            </>
          )}
        </Box>
      </Box>
      {footer && <Box sx={{ p: 1, borderTop: 1, borderColor: 'divider' }}>{footer}</Box>}
    </Paper>
  );
}
