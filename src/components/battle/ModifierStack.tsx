/**
 * ModifierStack - values that are added one after another, with what each one means and their total. Those that help are told
 * apart from those that hinder by their colour, their sign and their arrow.
 */
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import { Box, Typography, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { sum, type RollPart } from '../../domain/battle/dice';
import { partHelp, partName } from '../../utils/battleText';
import { formatModifier } from '../../utils/profileFormat';
import GameIcon from '../symbols/GameIcon';

interface Props {
  title: string;
  parts: RollPart[];
  totalLabel: string;
}

/** Room for the name and two lines of help, so that every modifier is as high as the rest, also between stacks. */
const ROW_HEIGHT = 74;

export default function ModifierStack({ title, parts, totalLabel }: Props) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const total = sum(parts.map(({ value }) => value));
  const colourOf = (value: number) => (value > 0 ? 'success.main' : value < 0 ? 'error.main' : colours.line);
  /** The value over its colour, so that it is read from afar. */
  const badge = (value: number) => {
    const Arrow = value < 0 ? ArrowDownwardIcon : ArrowUpwardIcon;
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.25, bgcolor: value === 0 ? colours.raised : colourOf(value), color: value === 0 ? 'text.primary' : colours.ground }}>
        {value !== 0 && <Arrow aria-hidden sx={{ fontSize: 18 }} />}
        <Typography component="span" sx={{ fontSize: '1.35rem', fontWeight: 700, lineHeight: 1 }}>{formatModifier(value)}</Typography>
      </Box>
    );
  };
  return (
    <Box role="group" aria-label={title}>
      <Typography sx={{ fontWeight: 700, mb: 0.75 }}>{title}</Typography>
      <Box component="ul" sx={{ display: 'grid', gridAutoRows: parts.length > 0 ? `minmax(${ROW_HEIGHT}px, 1fr)` : undefined, gap: 0.5, m: 0, p: 0, listStyle: 'none' }}>
        {parts.map((part, index) => {
          return (
            <Box
              key={index}
              component="li"
              sx={{ display: 'grid', gridTemplateColumns: '44px minmax(0, 1fr) 64px', bgcolor: colours.ground, border: '1px solid', borderColor: colourOf(part.value) }}
            >
              <GameIcon icon={part.key} sx={{ fontSize: 26, placeSelf: 'center', ml: 0.75, color: 'secondary.main' }} />
              <Box sx={{ px: 1.25, py: 0.75, alignSelf: 'center' }}>
                <Typography sx={{ fontWeight: 700, lineHeight: 1.25, '&::first-letter': { textTransform: 'uppercase' } }}>{partName(part, t)}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.3 }}>{partHelp(part, t)}</Typography>
              </Box>
              {badge(part.value)}
            </Box>
          );
        })}
        {parts.length === 0 && <Typography component="li" variant="body2" color="text.secondary">{t('battle.roll.noModifiers')}</Typography>}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 64px', mt: 0.75, minHeight: ROW_HEIGHT, border: `2px solid ${colours.sand}` }}>
        <Typography sx={{ px: 1.25, py: 0.75, alignSelf: 'center', fontSize: '1.15rem', fontWeight: 700, '&::first-letter': { textTransform: 'uppercase' } }}>{totalLabel}</Typography>
        {badge(total)}
      </Box>
    </Box>
  );
}
