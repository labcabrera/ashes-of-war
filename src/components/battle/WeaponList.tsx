/**
 * WeaponList - weapons of the unit that shoots. Each one is chosen and then given a target on the table. The weapons without a
 * target are grey.
 */
import CloseIcon from '@mui/icons-material/Close';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import GpsNotFixedIcon from '@mui/icons-material/GpsNotFixed';
import { Box, IconButton, Typography, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { WeaponAim } from '../../domain/battle/aims';
import { isRefusal } from '../../domain/battle/types';
import { reasonText, unitName } from '../../utils/battleText';
import { formatModifier } from '../../utils/profileFormat';
import GameIcon from '../symbols/GameIcon';

interface Props {
  weapons: WeaponAim[];
  /** The weapon that is waiting for a target. */
  chosen?: number;
  /** The targets make the vehicle fire everything, with this modifier. */
  fullFire?: number;
  onChoose: (weapon: number) => void;
  onRelease: (weapon: number) => void;
}

export default function WeaponList({ weapons, chosen, fullFire, onChoose, onRelease }: Props) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  return (
    <Box role="group" aria-label={t('battle.fire.weapons')} sx={{ display: 'grid', gap: 0.75 }}>
      {weapons.map(({ index, name: weaponName, count, target, shot, chance = 0, isFree, problem }) => {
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
                  {isFree && (
                    <Typography component="span" variant="body2" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'success.main', fontWeight: 600 }}>
                      <GameIcon icon="ownGunner" sx={{ fontSize: 18 }} />
                      {t('battle.fire.free')}
                    </Typography>
                  )}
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
      <Box role="status">
        {fullFire !== undefined && (
          <Box data-full-fire sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, border: `1px solid ${colours.sand}`, bgcolor: colours.raised }}>
            <GameIcon icon="fullFire" sx={{ fontSize: 26, flex: 'none' }} />
            <Typography variant="body2" sx={{ lineHeight: 1.3 }}>{t('battle.fire.full', { modifier: formatModifier(fullFire) })}</Typography>
          </Box>
        )}
      </Box>
      {weapons.length === 0 && <Typography color="text.secondary">{t('battle.fire.noWeapons')}</Typography>}
    </Box>
  );
}
