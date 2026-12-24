/**
 * BattleBar - over the table: the way back, the turn, the phases, and what goes on to the next one.
 */
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Box, Button, IconButton, Paper, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import { turnsOf } from '../../domain/battle/objectives';
import { roundOf } from '../../domain/battle/orders';
import type { Battle, Side } from '../../domain/battle/types';
import { sideName } from '../../utils/battleText';
import PageLink from '../common/PageLink';
import PhaseSteps from './PhaseSteps';
import ScoreBoard from './ScoreBoard';

interface Props {
  battle: Battle;
  isPlayable: boolean;
  /** Whether some unit can still do something. */
  hasPending: boolean;
  onNext: () => void;
  onZone: (zone: Side) => void;
  /** How to follow the computer, while it decides. */
  computer?: { isThinking: boolean; controls: ReactNode };
}

export default function BattleBar({ battle, isPlayable, hasPending, onNext, onZone, computer }: Props) {
  const { t } = useTranslation();
  const { phase, active, reaction, map } = battle;
  const hint = computer ? t(computer.isThinking ? 'battle.computer.thinking' : 'battle.computer.playing') : t(`battle.hint.${phase}`);
  const [a, b] = map.zones.map(({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 }));
  const isUpright = Math.abs(a!.y - b!.y) >= Math.abs(a!.x - b!.x);
  const isFirstBefore = isUpright ? a!.y <= b!.y : a!.x <= b!.x;
  const places = isUpright ? ['top', 'bottom'] : ['left', 'right'];
  return (
    <Paper square sx={{ px: 1, py: 0.5, flex: 'none', display: 'flex', flexWrap: { xs: 'wrap', md: 'nowrap' }, alignItems: 'center', columnGap: 1.5, rowGap: 1 }}>
      <IconButton component={PageLink} to="/battles" size="small" aria-label={t('battle.back')} title={t('battle.back')}><ArrowBackIcon /></IconButton>
      <Box sx={{ flex: '1 1 180px', minWidth: 0 }}>
        <Typography variant="h6" component="h2" sx={{ lineHeight: 1.2, ...(isPlayable ? { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } : { overflowWrap: 'anywhere' }) }}>
          {phase === 'initiative'
            ? t('battle.phase.initiative')
            : [battle.playerTurn > 0 && t('battle.turnOf', { turn: roundOf(battle), total: turnsOf(battle, battleRules) }), sideName(battle, active, t)].filter(Boolean).join(' · ')}
        </Typography>
        {/* One line: the rest is read by pointing at it. */}
        {isPlayable && <Typography variant="body2" color="text.secondary" noWrap title={hint}>{hint}</Typography>}
      </Box>
      <ScoreBoard battle={battle} />
      <PhaseSteps phase={phase} />
      {computer?.controls}
      {isPlayable && !computer && phase === 'zone' && ([0, 1] as const).map((zone) => (
        <Button key={zone} variant="outlined" size="small" onClick={() => onZone(zone)} sx={{ flexShrink: 0 }}>
          {t('battle.zone.choose', { number: zone + 1, place: t(`battle.zone.place.${places[(zone === 0) === isFirstBefore ? 0 : 1]}`) })}
        </Button>
      ))}
      {isPlayable && !computer && phase !== 'zone' && (
        <Button
          variant={hasPending ? 'outlined' : 'contained'}
          disabled={reaction !== undefined || (phase === 'deployment' && hasPending)}
          onClick={onNext}
          sx={{ flexShrink: 0 }}
        >
          {t(`battle.next.${phase}`)}
        </Button>
      )}
    </Paper>
  );
}
