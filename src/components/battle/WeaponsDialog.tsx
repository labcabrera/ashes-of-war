/**
 * WeaponsDialog - weapons of the unit that shoots. Each one is chosen and then given a target on the table, so it never
 * blocks the rest of the page and can be moved out of the way. The weapons without a target are grey.
 */
import CloseIcon from '@mui/icons-material/Close';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import GpsNotFixedIcon from '@mui/icons-material/GpsNotFixed';
import { Box, Button, IconButton, Paper, Typography, useTheme } from '@mui/material';
import { useRef, useState, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { WeaponAim } from '../../domain/battle/aims';
import { isRefusal } from '../../domain/battle/types';
import { reasonText, unitName } from '../../utils/battleText';

export type Corner = { top?: number; bottom?: number; left?: number; right?: number };

interface Props {
  name: string;
  weapons: WeaponAim[];
  /** The weapon that is waiting for a target. */
  chosen?: number;
  onChoose: (weapon: number) => void;
  onRelease: (weapon: number) => void;
  onShoot: () => void;
  onClose: () => void;
  /** Where it floats over the table. Without it, it takes its place on the page. */
  corner?: Corner;
}

export default function WeaponsDialog({ name, weapons, chosen, onChoose, onRelease, onShoot, onClose, corner }: Props) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const frame = useRef<HTMLDivElement>(null);
  const grip = useRef<{ x: number; y: number }>(undefined);
  const [moved, setMoved] = useState<Corner>();
  const ready = weapons.filter(({ shot }) => shot && !isRefusal(shot)).length;

  function handleDown(event: PointerEvent) {
    if (!corner || event.button !== 0 || (event.target as Element).closest('button')) return;
    const box = frame.current!.getBoundingClientRect();
    grip.current = { x: event.clientX - box.left, y: event.clientY - box.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleMove(event: PointerEvent) {
    const element = frame.current;
    if (!grip.current || !element?.offsetParent) return;
    const parent = element.offsetParent.getBoundingClientRect();
    const within = (value: number, room: number) => Math.max(0, Math.min(room, value));
    setMoved({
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
      aria-label={t('battle.fire.weaponsOf', { name })}
      elevation={corner ? 8 : 0}
      sx={{
        ...(corner && { position: 'absolute', zIndex: 2, width: 300, maxHeight: '75%', ...(moved ?? corner) }),
        display: 'flex', flexDirection: 'column', border: `1px solid ${colours.edge}`, bgcolor: colours.panel,
      }}
    >
      <Box
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={release}
        onPointerCancel={release}
        sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 1.5, borderBottom: 1, borderColor: 'divider', ...(corner && { cursor: 'move', touchAction: 'none', userSelect: 'none' }) }}
      >
        <Typography variant="h6" component="h2" sx={{ flex: 1, minWidth: 0 }}>{t('battle.fire.weapons')}</Typography>
        <IconButton aria-label={t('common.close')} onClick={onClose}><CloseIcon /></IconButton>
      </Box>

      <Box sx={{ p: 1, display: 'grid', gap: 1, overflowY: 'auto', ...(!corner && { gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }) }}>
        {weapons.map(({ index, name: weaponName, count, target, shot, chance = 0, problem }) => {
          const isChosen = index === chosen;
          const isAimed = target !== undefined && shot !== undefined && !isRefusal(shot);
          const Icon = isAimed ? GpsFixedIcon : GpsNotFixedIcon;
          return (
            <Box
              key={index}
              data-aimed={isAimed}
              sx={{
                border: `${isChosen ? 2 : 1}px solid ${isChosen ? colours.sand : colours.edge}`,
                p: isChosen ? 0 : '1px',
                bgcolor: isAimed ? colours.raised : colours.ground,
                color: isAimed ? 'text.primary' : 'text.secondary',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Box
                  component="button"
                  type="button"
                  aria-pressed={isChosen}
                  disabled={problem !== undefined}
                  onClick={() => onChoose(index)}
                  sx={{ flex: 1, minWidth: 0, display: 'flex', gap: 1, p: 1, font: 'inherit', textAlign: 'left', color: 'inherit', bgcolor: 'transparent', border: 0, cursor: problem ? 'default' : 'pointer' }}
                >
                  <Icon fontSize="small" sx={{ mt: 0.25, color: isAimed ? 'primary.main' : 'inherit' }} />
                  <Box component="span" sx={{ minWidth: 0 }}>
                    <Box component="span" sx={{ display: 'block', fontWeight: 600, lineHeight: 1.3 }}>{`${count} x ${weaponName}`}</Box>
                    <Typography component="span" variant="body2" sx={{ display: 'block' }}>
                      {problem
                        ? reasonText(problem, t)
                        : !target || !shot
                          ? t(isChosen ? 'battle.fire.waiting' : 'battle.fire.noTarget')
                          : isRefusal(shot)
                            ? `${unitName(target)}. ${reasonText(shot, t)}`
                            : t('battle.fire.aimed', { target: unitName(target), chance: Math.round(chance * 100) })}
                    </Typography>
                  </Box>
                </Box>
                {target && !problem && (
                  <IconButton size="small" aria-label={t('battle.fire.release', { weapon: weaponName })} title={t('battle.fire.release', { weapon: weaponName })} onClick={() => onRelease(index)}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                )}
              </Box>
            </Box>
          );
        })}
        {weapons.length === 0 && <Typography color="text.secondary">{t('battle.fire.noWeapons')}</Typography>}
      </Box>

      <Box sx={{ p: 1, borderTop: 1, borderColor: 'divider' }}>
        <Button fullWidth variant="contained" disabled={ready === 0} onClick={onShoot}>
          {ready === 0 ? t('battle.fire.shoot') : t('battle.fire.shootWith', { count: ready })}
        </Button>
      </Box>
    </Paper>
  );
}
