/**
 * FireModes - profiles of the weapon that shoots, with their values and what each one gives against its target. The player
 * chooses one before rolling, and it stays in sight afterwards.
 */
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { Box, Typography, useTheme } from '@mui/material';
import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import type { Placed } from '../../domain/battle/field';
import { effectRolls, ignoredRules, impactFor, type FireMode } from '../../domain/battle/fire';
import { isRefusal } from '../../domain/battle/types';
import type { Point } from '../../domain/map/types';
import type { Weapon, WeaponProfile } from '../../domain/types';
import { partName, reasonText } from '../../utils/battleText';
import { formatModifier, formatPenetration } from '../../utils/profileFormat';
import { IconLabel, type GameIconId } from '../symbols/GameIcon';

export interface FireModesProps {
  weapon: Weapon;
  modes: FireMode[];
  chosen: string;
  target: Placed;
  /** Where the shot comes from. */
  from: Point;
  /** Where the target is shot. */
  at?: Point;
  /** Without it, the way of shooting is already decided. */
  onChange?: (profile: string) => void;
}

export default function FireModes({ weapon, modes, chosen, target, from, at, onChange }: FireModesProps) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  /** Large while it is chosen. Afterwards the room is for the dice. */
  const isLarge = onChange !== undefined;
  const shown = onChange ? modes : modes.filter(({ profile }) => profile.id === chosen);
  const usable = modes.filter(({ shot }) => !isRefusal(shot));

  /** The arrows go through the modes, as in any group of options. */
  function handleKey(event: KeyboardEvent<HTMLElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step || !onChange) return;
    event.preventDefault();
    const index = usable.findIndex(({ profile }) => profile.id === chosen);
    const next = usable[(index + step + usable.length) % usable.length];
    if (!next) return;
    onChange(next.profile.id);
    event.currentTarget.querySelector<HTMLElement>(`[data-mode="${next.profile.id}"]`)?.focus();
  }

  const valuesOf = (profile: WeaponProfile): Array<[GameIconId, string | number]> => [
    ['shots', profile.shots],
    ['ballistic', formatModifier(profile.ballistic)],
    ['range', profile.rangeModifier],
    ...(profile.penetration ? [['penetration', formatPenetration(profile.penetration)] as [GameIconId, string]] : []),
    ...(profile.damage === undefined ? [] : [['damage', formatModifier(profile.damage)] as [GameIconId, string]]),
    ...(profile.suppressionModifier === undefined ? [] : [['suppression', formatModifier(profile.suppressionModifier)] as [GameIconId, string]]),
  ];

  return (
    <Box
      {...(onChange ? { role: 'radiogroup', onKeyDown: handleKey } : { role: 'group' })}
      aria-label={t(onChange ? 'battle.fire.chooseMode' : 'battle.fire.mode')}
      sx={{ mb: 2 }}
    >
      <Typography sx={{ fontWeight: 700, mb: 0.75 }}>{t(onChange ? 'battle.fire.chooseMode' : 'battle.fire.mode')}</Typography>
      <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: onChange && shown.length > 1 ? 'repeat(auto-fit, minmax(230px, 1fr))' : '1fr' }}>
        {shown.map(({ profile, shot }) => {
          const isChosen = profile.id === chosen;
          const isOut = isRefusal(shot);
          const impact = effectRolls(target, profile, battleRules).includes('damage') ? impactFor(target, from, profile, battleRules, at) : undefined;
          // The one of the weapon is among its values.
          const others = isOut ? [] : shot.modifiers.filter(({ key }) => key !== 'ballistic');
          const ignored = ignoredRules(weapon, profile, battleRules);
          const Icon = isChosen ? RadioButtonCheckedIcon : RadioButtonUncheckedIcon;
          return (
            <Box
              key={profile.id}
              data-mode={profile.id}
              {...(onChange && {
                component: 'button', type: 'button', role: 'radio', 'aria-checked': isChosen, disabled: isOut, tabIndex: isChosen ? 0 : -1,
                onClick: () => onChange(profile.id),
              })}
              sx={{
                display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', width: '100%', p: isLarge ? 2 : 1.25, font: 'inherit', textAlign: 'left', color: isOut ? 'text.secondary' : 'text.primary',
                bgcolor: isChosen ? colours.raised : colours.ground, border: '2px solid', borderColor: isChosen ? colours.sand : colours.line,
                cursor: onChange && !isOut ? 'pointer' : 'default',
              }}
            >
              <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: isLarge ? 0.5 : 0.75 }}>
                {onChange && <Icon aria-hidden />}
                <Box component="span" sx={{ flex: 1, fontSize: isLarge ? '1.2rem' : undefined, fontWeight: 700, lineHeight: 1.2 }}>{profile.name}</Box>
                {!isOut && !isLarge && <Box component="span" sx={{ fontWeight: 700 }}>{t('battle.fire.modeChance', { chance: Math.round(shot.chance * 100) })}</Box>}
              </Box>
              {!isOut && isLarge && <Box component="span" sx={{ mb: 1.25, fontSize: '1.3rem', fontWeight: 700, lineHeight: 1.2 }}>{t('battle.fire.modeChance', { chance: Math.round(shot.chance * 100) })}</Box>}
              <Box component="span" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2.5, rowGap: isLarge ? 1 : 0.5 }}>
                {valuesOf(profile).map(([icon, value]) => (
                  <Box key={icon} component="span">
                    <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block' }}><IconLabel icon={icon}>{t(`weapons.${icon}`)}</IconLabel></Typography>
                    <Box component="span" sx={{ fontSize: isLarge ? '1.3rem' : undefined, fontWeight: 700, lineHeight: isLarge ? 1.2 : undefined }}>{value}</Box>
                  </Box>
                ))}
              </Box>
              {isOut && <Typography component="span" variant={isLarge ? 'body1' : 'body2'} sx={{ display: 'block', mt: isLarge ? 1.25 : 0.75 }}>{reasonText(shot, t)}</Typography>}
              {others.length > 0 && (
                <Typography component="span" variant={isLarge ? 'body1' : 'body2'} sx={{ display: 'block', mt: isLarge ? 1.25 : 0.75, '&::first-letter': { textTransform: 'uppercase' } }}>
                  {others.map((modifier) => `${partName(modifier, t)} ${formatModifier(modifier.value)}`).join(', ')}
                </Typography>
              )}
              {!isOut && impact && (
                <Typography component="span" variant={isLarge ? 'body1' : 'body2'} sx={{ display: 'block', mt: isLarge ? 1.25 : 0.75 }}>
                  {t('battle.fire.armour', {
                    penetration: [
                      impact.penetration,
                      impact.angle !== 0 && formatModifier(impact.angle),
                      impact.armour > 0 && `+ D6 ${formatModifier(battleRules.values.penetrationDie)}`,
                    ].filter((part) => part !== false).join(' '),
                    armour: impact.armour,
                    facing: t(`battle.facing.${impact.facing}`),
                  })}
                </Typography>
              )}
              {ignored.length > 0 && <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{t('battle.fire.ignored', { rules: ignored.join(', ') })}</Typography>}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
