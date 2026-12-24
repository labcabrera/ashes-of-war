/**
 * BattleResultPanel - who wins a battle, and what each side has destroyed.
 */
import { Box, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { battleValues } from '../../data/battle';
import type { Battle, BattleResult } from '../../domain/battle/types';
import { sideName } from '../../utils/battleText';
import { ScoreTable } from './ScoreBoard';

export default function BattleResultPanel({ battle, result }: { battle: Battle; result: BattleResult }) {
  const { t } = useTranslation();
  const { winner, conceded, destroyed, points } = result;
  return (
    <Paper component="section" aria-labelledby="battle-result" sx={{ p: 2.5, mb: 2, borderColor: 'secondary.main', borderWidth: 2 }}>
      <Typography id="battle-result" variant="h2" sx={{ mb: 1 }}>
        {winner === undefined ? t('battle.result.draw') : t('battle.result.winner', { side: sideName(battle, winner, t) })}
      </Typography>
      {conceded !== undefined && <Typography>{t('battle.result.conceded', { side: sideName(battle, conceded, t) })}</Typography>}
      {points && ([0, 1] as const).map((side) => <Typography key={side} sx={{ fontWeight: 700 }}>{t('battle.result.points', { side: sideName(battle, side, t), points: points[side] })}</Typography>)}
      {([0, 1] as const).map((side) => (
        <Typography key={side}>
          {t(points ? 'battle.result.cost' : 'battle.result.destroyed', { side: sideName(battle, side, t), points: destroyed[side], total: battle.forces[side === 0 ? 1 : 0].cost })}
        </Typography>
      ))}
      {points && <Box sx={{ mt: 1.5, overflowX: 'auto' }}><ScoreTable battle={battle} /></Box>}
      {!points && conceded === undefined && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {t('battle.result.drawRule', { share: battleValues.drawShare * 100 })}
        </Typography>
      )}
    </Paper>
  );
}
