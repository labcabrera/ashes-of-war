/**
 * ArmyBudgetBar — points and resources spent by an army, marking the ones that exceed their limit.
 */
import { Box, Chip, LinearProgress, Stack, Typography } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useTranslation } from 'react-i18next';
import type { ArmyBudget } from '../../domain/army/types';
import { useCount } from '../../hooks/useCount';
import { IconLabel } from '../symbols/GameIcon';

interface Props {
  budget: ArmyBudget;
}

const onlyForScreenReaders = { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' };

const percentage = (spent: number, limit: number) => Math.min(100, (spent / Math.max(1, limit)) * 100);

export default function ArmyBudgetBar({ budget }: Props) {
  const { t } = useTranslation();
  const { spentPoints, totalPoints, pointsExceeded, resources } = budget;
  const shownPoints = useCount(spentPoints);
  const exceeded = <Chip icon={<WarningAmberIcon />} label={t('army.budget.exceeded')} color="error" size="small" />;

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: { xs: 2, sm: 4 } }}>
      <Box sx={{ position: 'relative' }}>
        {/* The figure moves, so screen readers get only the final one. */}
        <Box role="status" sx={onlyForScreenReaders}>
          {t('army.budget.points')}: {spentPoints} / {totalPoints}
        </Box>
        <Stack aria-hidden direction="row" spacing={1} sx={{ alignItems: 'baseline', mb: 0.75 }}>
          <Typography sx={{ typography: 'h1', fontSize: '3.25rem', fontVariantNumeric: 'tabular-nums' }}>{shownPoints}</Typography>
          <Typography sx={{ typography: 'h5', color: 'text.secondary' }}>
            / {totalPoints} {t('army.budget.points').toLocaleLowerCase()}
          </Typography>
        </Stack>
        <LinearProgress
          aria-hidden
          variant="determinate"
          value={percentage(spentPoints, totalPoints)}
          color={pointsExceeded ? 'error' : 'secondary'}
          sx={{ height: 10, mb: 0.75 }}
        />
        {pointsExceeded && exceeded}
      </Box>
      <Stack spacing={1} sx={{ justifyContent: 'center' }}>
        {resources.map((pool) => (
          <Box key={pool.key} sx={{ display: 'grid', gridTemplateColumns: '120px minmax(40px, 1fr) auto', gap: 1, alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary"><IconLabel icon={pool.key}>{t(`army.resources.${pool.key}`)}</IconLabel></Typography>
            <LinearProgress
              aria-hidden
              variant="determinate"
              value={percentage(pool.spent, pool.max)}
              color={pool.exceeded ? 'error' : 'info'}
              sx={{ height: 6 }}
            />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {pool.spent}/{pool.max} {pool.exceeded && exceeded}
            </Typography>
          </Box>
        ))}
      </Stack>
    </Box>
  );
}
