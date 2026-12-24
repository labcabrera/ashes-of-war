/**
 * BattleLog - what has happened in a battle, from the last thing to the first.
 */
import { Box, Paper, Typography } from '@mui/material';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Battle } from '../../domain/battle/types';
import { eventText } from '../../utils/battleText';

export default function BattleLog({ battle, isTall }: { battle: Battle; /** Takes all the height of its place, instead of its own. */ isTall?: boolean }) {
  const { t } = useTranslation();
  const { log, forces, units } = battle;
  const entries = useMemo(
    () => log.map((event, index) => ({ index, isTurn: event.type === 'turn', text: eventText(event, { forces, units }, t) })).reverse(),
    [log, forces, units, t],
  );
  return (
    <Paper component="section" aria-label={t('battle.log.title')} sx={{ p: 2, ...(isTall && { height: '100%', display: 'flex', flexDirection: 'column' }) }}>
      <Typography variant="h5" component="h2" sx={{ mb: 1 }}>{t('battle.log.title')}</Typography>
      {entries.length === 0 && <Typography color="text.secondary">{t('battle.log.empty')}</Typography>}
      <Box component="ol" reversed tabIndex={0} aria-label={t('battle.log.title')} sx={{ listStyle: 'none', m: 0, p: 0, ...(!isTall && { maxHeight: 340 }), overflowY: 'auto' }}>
        {entries.map(({ index, isTurn, text }) => (
          <Typography
            key={index}
            component="li"
            variant="body2"
            sx={{ py: 0.6, borderBottom: 1, borderColor: 'divider', overflowWrap: 'anywhere', ...(isTurn && { fontWeight: 700, color: 'secondary.main' }) }}
          >
            {text}
          </Typography>
        ))}
      </Box>
    </Paper>
  );
}
