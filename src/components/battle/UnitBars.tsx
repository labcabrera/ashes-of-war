/**
 * UnitBars - hit points and organisation left of a unit, as two bars with a mark for each point.
 */
import { Box, Typography, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import { fullHitPoints } from '../../domain/battle/fire';
import { MAX_DISORDER, type BattleUnit } from '../../domain/battle/types';

function Bar({ name, value, total, colour }: { name: string; value: number; total: number; colour: string }) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const text = t('battle.bar.value', { current: value, total });
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="body2" color="text.secondary">{name}</Typography>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>{text}</Typography>
      </Box>
      <Box role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} aria-valuetext={text} sx={{ display: 'flex', gap: '2px', height: 10 }}>
        {Array.from({ length: total }, (_, index) => (
          <Box key={index} sx={{ flex: 1, border: `1px solid ${index < value ? colour : colours.edge}`, bgcolor: index < value ? colour : colours.ground }} />
        ))}
      </Box>
    </Box>
  );
}

export default function UnitBars({ unit }: { unit: BattleUnit }) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  return (
    <Box sx={{ display: 'grid', gap: 0.75 }}>
      <Bar name={t('battle.bar.hitPoints')} value={Math.max(0, unit.hitPoints)} total={fullHitPoints(unit, battleRules)} colour={colours.sand} />
      <Bar name={t('battle.bar.organisation')} value={MAX_DISORDER - unit.disorder} total={MAX_DISORDER} colour={colours.blue} />
    </Box>
  );
}
