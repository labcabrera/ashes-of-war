/**
 * RollFlow - the groups of dice already rolled for an order, in their order, with what they needed and gave. Those of an attack
 * are under the phase that they resolve.
 */
import { Box, Typography, useTheme } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { groupsOf, outcomeOf, type RollKind, type RollRequest } from '../../domain/battle/dice';
import type { Battle } from '../../domain/battle/types';
import { dieName, rollSummary } from '../../utils/battleText';
import DieFace from '../symbols/DieFace';
import GameIcon from '../symbols/GameIcon';
import { STAGE_ICONS, stageOf, type Stage } from './rollStages';
import { MARKS } from './rollMarks';
import { RollBrief } from './RollSum';

export interface RolledStep {
  request: RollRequest;
  values: number[];
  /** Results of each die before being rolled again. */
  before: number[][];
}

interface StepProps {
  number: number;
  title: string;
  isCurrent?: boolean;
  /** Only in the first step of a phase of an attack. */
  stage?: Stage;
  children: ReactNode;
}

/** Name of a phase over its rolls, and what they decide. */
function StageBand({ stage, isCurrent }: { stage: Stage; isCurrent: boolean }) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  return (
    <Box sx={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1, px: 1, py: 0.5, mb: 1, bgcolor: colours.raised, borderLeft: `4px solid ${isCurrent ? colours.sand : colours.edge}` }}>
      <GameIcon icon={STAGE_ICONS[stage]} sx={{ fontSize: 22 }} />
      <Typography sx={{ fontWeight: 700 }}>{t(`battle.roll.stage.${stage}`)}</Typography>
      {stage !== 'result' && <Typography variant="body2" color="text.secondary">{t(`battle.roll.stageHelp.${stage}`)}</Typography>}
    </Box>
  );
}

/** A step of the flow, with its number and its line down to the next one. */
export function FlowStep({ number, title, isCurrent = false, stage, children }: StepProps) {
  const { colours } = useTheme();
  return (
    <Box component="li" aria-current={isCurrent ? 'step' : undefined} sx={{ display: 'grid', gridTemplateColumns: '28px minmax(0, 1fr)', columnGap: 1.5 }}>
      {stage && <StageBand stage={stage} isCurrent={isCurrent} />}
      <Box aria-hidden sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Box
          sx={{
            width: 28, height: 28, flex: 'none', display: 'grid', placeItems: 'center', fontWeight: 700, border: `2px solid ${isCurrent ? colours.sand : colours.edge}`,
            bgcolor: isCurrent ? colours.sand : 'transparent', color: isCurrent ? colours.ground : 'text.secondary',
          }}
        >
          {number}
        </Box>
        {!isCurrent && <Box sx={{ flex: 1, width: '2px', bgcolor: colours.edge }} />}
      </Box>
      <Box sx={{ pb: 2, minWidth: 0 }}>
        <Typography variant={isCurrent ? 'h5' : 'h6'} component="h3" sx={{ lineHeight: '28px' }}>{title}</Typography>
        {children}
      </Box>
    </Box>
  );
}

/** The phase that a step opens, or nothing when it goes on with that of the previous one. */
export function openedStage(steps: RolledStep[], index: number, kind: RollKind): Stage | undefined {
  const stage = stageOf(kind);
  const before = steps[index - 1];
  return before && stageOf(before.request.kind) === stage ? undefined : stage;
}

export default function RollFlow({ battle, steps }: { battle: Battle; steps: RolledStep[] }) {
  const { t } = useTranslation();
  return steps.map(({ request: { kind, dice }, values, before }, step) => (
    <FlowStep key={step} number={step + 1} title={t(`battle.roll.title.${kind}`)} stage={openedStage(steps, step, kind)}>
      {groupsOf(dice).map(({ die, indexes }) => (
        <Box key={indexes[0]} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 0.5, mb: 0.5 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
            {indexes.map((index) => {
              const value = values[index]!;
              const outcome = outcomeOf(die, value);
              const Mark = outcome && MARKS[outcome];
              const old = before[index]?.length ? t('battle.roll.before', { values: before[index].join(', ') }) : undefined;
              return (
                <Box key={index} title={old} sx={{ display: 'flex', alignItems: 'center' }}>
                  <DieFace value={value} size={26} isFaint={outcome === 'fail'} label={[value, outcome && t(`battle.roll.outcome.${outcome}`), old].filter(Boolean).join(', ')} />
                  {Mark && <Mark aria-hidden sx={{ fontSize: 14, color: outcome === 'fail' ? 'text.secondary' : 'text.primary' }} />}
                </Box>
              );
            })}
          </Box>
          <Box>
            {dieName(battle, die, t) !== dieName(battle, dice[0]!, t) && <Typography variant="body2">{dieName(battle, die, t)}</Typography>}
            <RollBrief die={die} />
          </Box>
        </Box>
      ))}
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{rollSummary(dice, values, t)}</Typography>
    </FlowStep>
  ));
}
