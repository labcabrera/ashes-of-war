/**
 * CoverPicker - cover of the target of a shot. The table gives it, and the players can choose another one before rolling.
 */
import CheckIcon from '@mui/icons-material/Check';
import { Box, Typography, useTheme } from '@mui/material';
import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { CoverChoice } from '../../domain/battle/fire';
import type { Cover } from '../../domain/battle/types';
import { formatModifier } from '../../utils/profileFormat';
import GameIcon, { type GameIconId } from '../symbols/GameIcon';

const ICONS: Record<Cover, GameIconId> = { none: 'open', light: 'coverLight', heavy: 'coverHeavy', fortified: 'coverFortified' };

export interface CoverPickerProps {
  choices: CoverChoice[];
  onTable: Cover;
  /** Only when it is not that of the table. */
  chosen?: Cover;
  /** Infantry and crews can avoid casualties. */
  hasSaves: boolean;
  /** Those with which the shot could not hit. */
  impossible?: readonly Cover[];
  /** Without it, it is already decided. */
  onChange?: (cover?: Cover) => void;
}

export default function CoverPicker({ choices, onTable, chosen, hasSaves, impossible = [], onChange }: CoverPickerProps) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const current = chosen ?? onTable;

  if (!onChange) {
    return (
      <Typography sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <GameIcon icon={ICONS[current]} />
        {t(chosen ? 'battle.roll.cover.chosen' : 'battle.roll.cover.fromTable', { cover: t(`maps.cover.${current}`) })}
      </Typography>
    );
  }

  const choose = (cover: Cover) => onChange(cover === onTable ? undefined : cover);

  /** The arrows go through the choices, as in any group of options. */
  function handleKey(event: KeyboardEvent<HTMLElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const usable = choices.filter(({ cover }) => !impossible.includes(cover));
    const index = usable.findIndex(({ cover }) => cover === current);
    const { cover } = usable[(index + step + usable.length) % usable.length]!;
    choose(cover);
    event.currentTarget.querySelector<HTMLElement>(`[data-cover="${cover}"]`)?.focus();
  }

  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1, mb: 0.75 }}>
        <Typography id="cover-title" sx={{ fontWeight: 700 }}>{t('battle.roll.cover.title')}</Typography>
        <Typography variant="body2" color="text.secondary">{t('battle.roll.cover.help')}</Typography>
      </Box>
      <Box role="radiogroup" aria-labelledby="cover-title" onKeyDown={handleKey} sx={{ display: 'grid', gap: 0.75, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        {choices.map(({ cover, modifier, save }) => {
          const isChosen = cover === current;
          const isImpossible = impossible.includes(cover);
          return (
            <Box
              key={cover}
              component="button"
              type="button"
              role="radio"
              aria-checked={isChosen}
              disabled={isImpossible}
              tabIndex={isChosen ? 0 : -1}
              data-cover={cover}
              onClick={() => choose(cover)}
              sx={{
                position: 'relative', display: 'flex', alignItems: 'center', gap: 1, px: 1, py: 0.75, font: 'inherit', textAlign: 'left', cursor: isImpossible ? 'default' : 'pointer', color: isImpossible ? 'text.secondary' : 'text.primary',
                bgcolor: isChosen ? colours.raised : colours.ground, border: `2px solid ${isChosen ? colours.sand : colours.line}`,
              }}
            >
              <GameIcon icon={ICONS[cover]} sx={{ fontSize: 30, color: isChosen ? 'secondary.main' : 'text.secondary' }} />
              <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                <Box component="span" sx={{ display: 'block', fontWeight: 700, lineHeight: 1.2 }}>{t(`maps.cover.${cover}`)}</Box>
                <Typography component="span" variant="body2" sx={{ display: 'block', lineHeight: 1.3 }}>{isImpossible ? t('battle.reason.outOfReach') : t('battle.roll.cover.toHit', { value: formatModifier(modifier) })}</Typography>
                {hasSaves && (
                  <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>
                    {save === undefined ? t('battle.roll.cover.noSave') : t('battle.roll.cover.save', { need: save })}
                  </Typography>
                )}
              </Box>
              {isChosen && <CheckIcon aria-hidden sx={{ position: 'absolute', top: 4, right: 4, fontSize: 20 }} />}
              {cover === onTable && (
                <Typography component="span" variant="caption" sx={{ position: 'absolute', bottom: 6, right: 6, px: 0.5, border: `1px solid ${colours.edge}`, lineHeight: 1.4 }}>
                  {t('battle.roll.cover.onTable')}
                </Typography>
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
