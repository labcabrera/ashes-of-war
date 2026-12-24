/**
 * UnitBars - hit points of a unit, and the organisation that it has lost, with the counters that it would have beside it on a table.
 */
import { Box, Typography, useTheme } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import { isInfantry } from '../../domain/battle/field';
import { countersOf, fullHitPoints } from '../../domain/battle/fire';
import { MAX_DISORDER, type BattleUnit } from '../../domain/battle/types';
import { IconLabel, type GameIconId } from '../symbols/GameIcon';

function Value({ icon, name, value, total, detail, children }: { icon: GameIconId; name: string; value: number; total: number; detail?: string; children: ReactNode }) {
  const { t } = useTranslation();
  const text = [t('battle.bar.value', { current: value, total }), detail].filter(Boolean).join(', ');
  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="body2" color="text.secondary"><IconLabel icon={icon}>{name}</IconLabel></Typography>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>{text}</Typography>
      </Box>
      <Box role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={total} aria-valuenow={value} aria-valuetext={text} sx={{ display: 'flex', alignItems: 'center', gap: '4px', height: 16 }}>
        {children}
      </Box>
    </Box>
  );
}

/** Casualties are square and organisation is round, so that they are told apart without colours. */
function Counter({ colour, isRound }: { /** Without it, its place is empty. */ colour?: string; isRound?: boolean }) {
  const { colours } = useTheme();
  return <Box sx={{ width: 14, height: 14, borderRadius: isRound ? '50%' : 0, border: `1px solid ${colour ?? colours.edge}`, bgcolor: colour ?? colours.ground }} />;
}

export default function UnitBars({ unit }: { unit: BattleUnit }) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const total = fullHitPoints(unit, battleRules);
  const hitPoints = Math.max(0, unit.hitPoints);
  const { casualties, organisation } = countersOf(unit, battleRules);
  const listOf = (count: number, draw: (index: number) => ReactNode) => Array.from({ length: count }, (_, index) => draw(index));
  return (
    <Box sx={{ display: 'grid', gap: 0.75 }}>
      <Value icon="hitPoints" name={t('battle.bar.hitPoints')} value={hitPoints} total={total}>
        {isInfantry(unit, battleRules)
          ? listOf(total, (index) => <Counter key={index} colour={index < total - hitPoints ? colours.red : undefined} />)
          : listOf(total, (index) => (
            <Box key={index} sx={{ flex: 1, height: 10, border: `1px solid ${index < hitPoints ? colours.sand : colours.edge}`, bgcolor: index < hitPoints ? colours.sand : colours.ground }} />
          ))}
      </Value>
      <Value
        icon="disorder"
        name={t('battle.bar.disorder')}
        value={unit.disorder}
        total={MAX_DISORDER}
        detail={casualties > 0 ? t('battle.bar.casualties', { count: casualties }) : undefined}
      >
        {listOf(MAX_DISORDER, (index) => (
          <Counter
            key={index}
            isRound={index >= casualties}
            colour={index < casualties ? colours.red : index < casualties + organisation ? colours.blue : undefined}
          />
        ))}
      </Value>
    </Box>
  );
}
