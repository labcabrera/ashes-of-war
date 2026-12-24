/**
 * AttackStages - the phases of an attack in one line, with the one being rolled marked by more than its colour.
 */
import CheckIcon from '@mui/icons-material/Check';
import RemoveIcon from '@mui/icons-material/Remove';
import { Box, Typography, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { RollKind } from '../../domain/battle/dice';
import GameIcon from '../symbols/GameIcon';
import { STAGE_ICONS, stagesOf } from './rollStages';

interface Props {
  effects: readonly RollKind[];
  rolled: readonly RollKind[];
  current?: RollKind;
}

export default function AttackStages({ effects, rolled, current }: Props) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  return (
    <Box component="ol" aria-label={t('battle.roll.stages')} sx={{ display: 'flex', gap: 0.5, m: 0, p: 0, listStyle: 'none' }}>
      {stagesOf(effects, rolled, current).map(({ stage, state }) => {
        const isCurrent = state === 'current';
        const isReached = isCurrent || state === 'done';
        return (
          <Box
            key={stage}
            component="li"
            aria-current={isCurrent ? 'step' : undefined}
            sx={{
              flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 1, px: 1.25, py: 0.75,
              color: isCurrent ? colours.ground : isReached ? 'text.primary' : 'text.secondary',
              bgcolor: isCurrent ? colours.sand : colours.ground,
              borderBottom: `4px ${state === 'skipped' || state === 'pending' ? 'dashed' : 'solid'} ${isReached ? colours.sand : colours.edge}`,
            }}
          >
            <GameIcon icon={STAGE_ICONS[stage]} sx={{ fontSize: 26, display: { xs: 'none', sm: 'block' } }} />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography sx={{ fontFamily: 'h6.fontFamily', fontSize: '1.1rem', fontWeight: isCurrent ? 700 : 600, lineHeight: 1.15 }}>{t(`battle.roll.stage.${stage}`)}</Typography>
              <Typography variant="body2" sx={{ lineHeight: 1.2 }}>{t(`battle.roll.stageState.${state}`)}</Typography>
            </Box>
            {state === 'done' && <CheckIcon aria-hidden sx={{ fontSize: 20 }} />}
            {state === 'skipped' && <RemoveIcon aria-hidden sx={{ fontSize: 20 }} />}
          </Box>
        );
      })}
    </Box>
  );
}
