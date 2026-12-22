/**
 * ArmyBudgetBar — points and resources spent by an army, marking the ones that exceed their limit.
 */
import { Box, Typography, LinearProgress, Chip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ArmyBudget } from '../../domain/army/types';

interface Props {
  budget: ArmyBudget;
}

export default function ArmyBudgetBar({ budget }: Props) {
  const { t } = useTranslation();
  const pct = Math.min(100, (budget.spentPoints / budget.totalPoints) * 100);

  return (
    <Box sx={{ mb: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
        <Typography variant="body2">
          {t('army.budget.points')}: {budget.spentPoints} / {budget.totalPoints}
        </Typography>
        {budget.pointsExceeded && (
          <Chip label={t('army.budget.exceeded')} color="error" size="small" />
        )}
      </Box>
      <LinearProgress
        variant="determinate"
        value={pct}
        color={budget.pointsExceeded ? 'error' : 'primary'}
        sx={{ height: 8, borderRadius: 1 }}
      />
      {budget.resources.map((pool) => (
        <Box key={pool.key} sx={{ display: 'flex', gap: 1, mt: 0.75, alignItems: 'center' }}>
          <Typography variant="caption" sx={{ minWidth: 90 }}>
            {t(`army.resources.${pool.key}`)}:
          </Typography>
          <LinearProgress
            variant="determinate"
            value={pool.exceeded ? 100 : (pool.spent / Math.max(1, pool.max)) * 100}
            color={pool.exceeded ? 'error' : 'secondary'}
            sx={{ flex: 1, height: 6, borderRadius: 1, bgcolor: 'action.selected' }}
          />
          <Typography variant="caption">
            {pool.spent}/{pool.max}
          </Typography>
          {pool.exceeded && <Chip label={t('army.budget.exceeded')} color="error" size="small" />}
        </Box>
      ))}
    </Box>
  );
}
