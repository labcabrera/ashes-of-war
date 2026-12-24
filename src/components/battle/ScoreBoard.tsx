/**
 * ScoreBoard - the points of both sides, always in sight. It opens who controls each objective and what each turn has given.
 */
import { Box, Button, Popover, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules, battleValues } from '../../data/battle';
import { controlOf, pointsOf } from '../../domain/battle/objectives';
import type { Battle, Side } from '../../domain/battle/types';
import { sideName } from '../../utils/battleText';

/** Points of each side by turn. What is scored in the turn of the other one belongs to that turn. */
function byTurn({ log }: Pick<Battle, 'log'>) {
  const turns: Array<{ turn: number; objectives: [number, number]; destroyed: [number, number] }> = [];
  for (const event of log) {
    if (event.type === 'turn' && turns[turns.length - 1]?.turn !== event.turn) turns.push({ turn: event.turn, objectives: [0, 0], destroyed: [0, 0] });
    const last = turns[turns.length - 1];
    if (event.type === 'score' && last) last[event.reason === 'destroyed' ? 'destroyed' : 'objectives'][event.side] += event.points;
  }
  return turns;
}

/** What each side has scored, turn by turn. */
export function ScoreTable({ battle }: { battle: Battle }) {
  const { t } = useTranslation();
  const points = pointsOf(battle);
  const SIDES = [0, 1] as const;
  return (
    <Table size="small" aria-label={t('battle.score.title')} sx={{ width: 'auto' }}>
      <TableHead>
        <TableRow>
          <TableCell rowSpan={2}>{t('battle.score.turn')}</TableCell>
          {SIDES.map((side) => <TableCell key={side} colSpan={2} align="center">{t(`battle.side.${side}`)}</TableCell>)}
        </TableRow>
        <TableRow>
          {SIDES.flatMap((side) => (['objectives', 'destroyed'] as const).map((kind) => <TableCell key={`${side}-${kind}`} align="right">{t(`battle.score.${kind}`)}</TableCell>))}
        </TableRow>
      </TableHead>
      <TableBody>
        {byTurn(battle).map(({ turn, objectives, destroyed }) => (
          <TableRow key={turn}>
            <TableCell component="th" scope="row">{turn}</TableCell>
            {SIDES.flatMap((side) => [
              <TableCell key={`${side}-objectives`} align="right">{objectives[side]}</TableCell>,
              <TableCell key={`${side}-destroyed`} align="right">{destroyed[side]}</TableCell>,
            ])}
          </TableRow>
        ))}
        <TableRow>
          <TableCell component="th" scope="row" sx={{ fontWeight: 700 }}>{t('battle.score.total')}</TableCell>
          {SIDES.map((side) => <TableCell key={side} colSpan={2} align="right" sx={{ fontWeight: 700 }}>{points[side]}</TableCell>)}
        </TableRow>
      </TableBody>
    </Table>
  );
}

export default function ScoreBoard({ battle }: { battle: Battle }) {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement>();
  const { objectives } = battle;
  if (!objectives) return null;
  const [a, b] = pointsOf(battle);
  const holderOf = (side: Side | null) => (side === null ? t('battle.objectives.nobody') : sideName(battle, side, t));
  const { command, hold, contest } = battleValues.objectives;
  const { low, medium, high } = battleValues.destroyed;
  return (
    <>
      <Button
        color="inherit"
        aria-haspopup="dialog"
        aria-expanded={anchor !== undefined}
        aria-label={t('battle.score.open', { a, b })}
        title={t('battle.score.title')}
        onClick={({ currentTarget }) => setAnchor(currentTarget)}
        sx={{ flexShrink: 0, gap: 1, px: 1, py: 0.25, border: 1, borderColor: 'divider', fontVariantNumeric: 'tabular-nums' }}
      >
        {([a, b] as const).map((points, side) => (
          <Box key={side} component="span" sx={{ display: 'inline-flex', alignItems: 'baseline', gap: 0.5, borderBottom: 3, borderBottomStyle: side === 0 ? 'dashed' : 'dotted', borderColor: side === 0 ? 'info.main' : 'warning.main' }}>
            <Typography component="span" variant="body2">{'AB'[side]}</Typography>
            <Typography component="span" variant="h5" sx={{ lineHeight: 1.1 }}>{points}</Typography>
          </Box>
        ))}
      </Button>
      <Popover
        open={anchor !== undefined}
        anchorEl={anchor}
        onClose={() => setAnchor(undefined)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        slotProps={{ paper: { role: 'dialog', 'aria-label': t('battle.score.title'), sx: { p: 2, maxWidth: 460 } } }}
      >
        <Typography variant="h5" component="h2" sx={{ mb: 1 }}>{t('battle.score.title')}</Typography>
        <Box component="ul" sx={{ m: 0, mb: 1.5, pl: 2.5 }}>
          {objectives.map((objective) => (
            <li key={objective.id}>{t('battle.objectives.mark', { number: objective.id, holder: holderOf(controlOf(battle, battleRules, objective)) })}</li>
          ))}
        </Box>
        {battle.playerTurn > 0 && <ScoreTable battle={battle} />}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          {t('battle.score.rules', { command, hold, contest, low: low.points, medium: medium.points, high: high.points, lowCost: low.upTo, mediumCost: medium.upTo })}
        </Typography>
      </Popover>
    </>
  );
}
