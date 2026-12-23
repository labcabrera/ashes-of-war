/**
 * PhaseSteps - the phases of a turn, or the steps before the first one, with the current one marked.
 */
import CheckIcon from '@mui/icons-material/Check';
import { Box, useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { Phase } from '../../domain/battle/types';

const PREPARATION: Phase[] = ['initiative', 'zone', 'deployment'];
const TURN: Phase[] = ['command', 'movement', 'actions', 'combat'];

export default function PhaseSteps({ phase }: { phase: Phase }) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const phases = PREPARATION.includes(phase) ? PREPARATION : TURN;
  const current = phases.indexOf(phase);
  return (
    <Box component="ol" aria-label={t('battle.phases')} sx={{ display: 'flex', flex: '2 1 400px', m: 0, p: 0, gap: 0.5, listStyle: 'none' }}>
      {phases.map((step, index) => {
        const isCurrent = index === current;
        const isDone = index < current;
        return (
          <Box
            key={step}
            component="li"
            aria-current={isCurrent ? 'step' : undefined}
            sx={{
              flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.75, px: 1, py: 0.75,
              fontFamily: 'h6.fontFamily', fontWeight: isCurrent ? 700 : 500, lineHeight: 1.2, textAlign: 'center',
              color: isCurrent ? colours.ground : 'text.secondary',
              bgcolor: isCurrent ? colours.sand : colours.ground,
              borderBottom: `3px solid ${isDone || isCurrent ? colours.sand : colours.edge}`,
            }}
          >
            {isDone ? <CheckIcon aria-hidden sx={{ fontSize: 18 }} /> : <span aria-hidden>{index + 1}</span>}
            {t(`battle.phase.${step}`)}
          </Box>
        );
      })}
    </Box>
  );
}
