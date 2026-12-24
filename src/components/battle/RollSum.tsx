/**
 * RollSum - totals of what is added to some dice: in one line for a past step, or explained for the current one.
 */
import { Box, Typography, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { sum, type DieRequest, type RollKind } from '../../domain/battle/dice';
import { formatModifier } from '../../utils/profileFormat';
import ModifierStack from './ModifierStack';

/** Texts of the rolls whose value to reach is not the to-hit. */
const GOALS: Partial<Record<RollKind, { name: string; because: string }>> = {
  suppression: { name: 'resilience', because: 'becauseCheck' },
  recover: { name: 'recover', because: 'becauseRecover' },
  save: { name: 'save', because: 'becauseSave' },
  penetration: { name: 'penetration', because: 'becausePenetration' },
};

function useTotals({ parts, impact, failsOnOne, bonus, need, isD3 }: DieRequest) {
  const { t } = useTranslation();
  const excess = impact && sum(impact.map(({ value }) => value));
  return {
    d3Text: isD3 && t('battle.roll.d3'),
    total: isD3 ? undefined : parts ? sum(parts.map(({ value }) => value)) : bonus,
    need: need === undefined ? undefined : Math.max(failsOnOne ? 2 : 1, need),
    impactText: excess !== undefined && t(excess > 0 ? 'battle.roll.through' : 'battle.roll.stopped', { excess: formatModifier(excess) }),
  };
}

export function RollBrief({ die }: { die: DieRequest }) {
  const { t } = useTranslation();
  const { total, need, impactText, d3Text } = useTotals(die);
  return (
    <Typography variant="body2" color="text.secondary">
      {[impactText, d3Text, total !== undefined && t('battle.roll.bonus', { bonus: formatModifier(total) }), need !== undefined && t('battle.roll.need', { need })].filter(Boolean).join(' · ')}
    </Typography>
  );
}

/** The two values that matter, over the dice. */
export function RollFigures({ kind, die }: { kind: RollKind; die: DieRequest }) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const { total, need, impactText, d3Text } = useTotals(die);
  const { goal } = die;
  const { name, because } = GOALS[kind] ?? { name: 'toHit', because: 'because' };
  const figure = (label: string, value: string) => (
    <Box sx={{ px: 1.5, py: 0.5, bgcolor: colours.ground, border: `1px solid ${colours.edge}`, minWidth: 120 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography component="div" variant="h4">{value}</Typography>
    </Box>
  );
  return (
    <Box sx={{ mb: 1 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {goal !== undefined && figure(t(`battle.roll.goalName.${name}`), String(goal))}
        {total !== undefined && figure(t('battle.roll.total'), formatModifier(total))}
        {need !== undefined && figure(t('battle.roll.onDie'), `${need}+`)}
      </Box>
      {impactText && <Typography sx={{ mt: 0.75, fontWeight: 600 }}>{impactText}</Typography>}
      {d3Text && <Typography sx={{ fontWeight: 600 }}>{d3Text}</Typography>}
      {goal !== undefined && total !== undefined && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
          {t(`battle.roll.${because}`, { need, goal, armour: goal - 1, total: formatModifier(total) })}
        </Typography>
      )}
    </Box>
  );
}

/** Everything that is added, at one side of the dice. */
export function RollModifiers({ die: { parts, impact } }: { die: DieRequest }) {
  const { t } = useTranslation();
  return (
    <>
      {impact && <ModifierStack title={t('battle.roll.impact')} parts={impact} totalLabel={t('battle.roll.part.excess')} />}
      {parts && <ModifierStack title={t('battle.roll.modifiers')} parts={parts} totalLabel={t('battle.roll.total')} />}
    </>
  );
}
