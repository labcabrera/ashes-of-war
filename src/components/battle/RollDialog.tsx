/**
 * RollDialog - the dice of an order, group by group: those already rolled, the ones to roll now, at random or with the results of
 * real dice, and what an attack has done at its end.
 */
import CasinoIcon from '@mui/icons-material/Casino';
import CheckIcon from '@mui/icons-material/Check';
import ReplayIcon from '@mui/icons-material/Replay';
import { Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, ToggleButton, Typography } from '@mui/material';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { groupsOf, outcomeOf, rollAgain, worthOf, type RollKind, type RollNeeded } from '../../domain/battle/dice';
import { battleValues } from '../../data/battle';
import { extraModifier } from '../../domain/battle/fire';
import type { Battle, Extra } from '../../domain/battle/types';
import { dieName, rollSummary } from '../../utils/battleText';
import { formatModifier } from '../../utils/profileFormat';
import DieFace from '../symbols/DieFace';
import GameIcon from '../symbols/GameIcon';
import AttackStages from './AttackStages';
import CoverPicker, { type CoverPickerProps } from './CoverPicker';
import FireModes, { type FireModesProps } from './FireModes';
import RollFlow, { FlowStep, openedStage, type RolledStep } from './RollFlow';
import { MARKS } from './rollMarks';
import { RollFigures, RollModifiers } from './RollSum';

const FACES = [1, 2, 3, 4, 5, 6];
const MANY = 12;

interface Props {
  battle: Battle;
  /** The group to roll. Without it, the order has ended. */
  roll?: RollNeeded;
  done: RolledStep[];
  /** What the attack has done. */
  results?: string[];
  /** Another weapon shoots after this one. */
  hasNext: boolean;
  /** What the dice are for, such as the weapon and its target. */
  detail?: string;
  /** Profiles of the weapon that shoots. */
  modes?: FireModesProps;
  /** Cover of the target. */
  cover?: CoverPickerProps;
  /** Rolls that can come after those of the shots. Without them, it is not an attack. */
  effects?: readonly RollKind[];
  /** Modifiers that the players can add before the first roll of an attack, and those that they have added. */
  extras?: { options: Extra[]; chosen: Extra[]; onChange: (extras: Extra[]) => void };
  /** Dice of the group that the computer rolls: they are not entered nor rolled again. */
  computerDice?: ReadonlySet<number>;
  onDone: (step: RolledStep) => void;
  onEnd: () => void;
  /** Without it, the roll cannot be left. */
  onCancel?: () => void;
}

/** With many steps, the last one is what matters. It is a component because the content of a dialog appears after its effects. */
function KeptInView({ when, children }: { /** Without it, it is left where it is. */ when?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Without returning its value: some browsers give a promise, which is not a cleanup function.
    if (when) box.current?.scrollIntoView({ block: 'nearest' });
  }, [when]);
  return <div ref={box}>{children}</div>;
}

export default function RollDialog({ battle, roll, done, results, hasNext, detail, modes, cover, effects, extras, computerDice, onDone, onEnd, onCancel }: Props) {
  const { t } = useTranslation();
  const dice = roll?.request.dice ?? [];
  const [mode, setMode] = useState<'random' | 'manual'>();
  const [entered, setValues] = useState<Array<number | undefined>>([]);
  // Until something is rolled, the player can change the way of shooting, and with it how many dice there are.
  const values = mode ? entered : dice.map(() => undefined);
  const [current, setCurrent] = useState(0);
  /** Dice chosen to be rolled again. */
  const [chosen, setChosen] = useState<number[]>([]);
  const [before, setBefore] = useState<number[][]>([]);
  const [times, setTimes] = useState(0);
  const facesRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const isOfPlayer = (index: number) => !computerDice?.has(index);
  const isComplete = values.every((value) => value !== undefined);
  const canCancel = roll && onCancel && mode !== 'random';

  // The next thing to press is always at hand.
  useEffect(() => {
    if (mode && isComplete) continueRef.current?.focus();
    else if (mode === 'manual') facesRef.current?.querySelector('button')?.focus();
  }, [mode, isComplete]);

  /** Gives a result to the current die, and goes on to the next one without it. */
  function enter(value: number) {
    const next = values.map((old, index) => (index === current ? value : old));
    setValues(next);
    const following = [...next.keys()].map((step) => (current + 1 + step) % next.length).find((index) => next[index] === undefined);
    setCurrent(following ?? current);
  }

  /** Rolls the chosen dice again, or all of them. */
  function repeat() {
    if (!roll) return;
    const indexes = chosen.length > 0 ? chosen : [...dice.keys()].filter(isOfPlayer);
    const fresh = rollAgain(roll, times + 1, indexes.length);
    // What was rolled before only helps to follow the change of some dice among others.
    const isAll = indexes.length === dice.length;
    setBefore(dice.map((_, index) => (isAll ? [] : indexes.includes(index) ? [...(before[index] ?? []), values[index]!] : before[index] ?? [])));
    setValues(values.map((old, index) => (indexes.includes(index) ? fresh[indexes.indexOf(index)] : old)));
    setTimes(times + 1);
    setChosen([]);
  }

  function handleKey(event: KeyboardEvent) {
    const value = Number(event.key);
    if (mode !== 'manual' || !FACES.includes(value)) return;
    event.preventDefault();
    enter(value);
  }

  const toggle = (index: number) => setChosen(chosen.includes(index) ? chosen.filter((other) => other !== index) : [...chosen, index]);

  /** Adds or removes a modifier. There is only one kind of smoke. */
  function changeExtra(extra: Extra) {
    if (!extras) return;
    const { key } = extraModifier(battleValues, extra);
    const others = extras.chosen.filter((other) => extraModifier(battleValues, other).key !== key);
    extras.onChange(extras.chosen.includes(extra) ? others : [...others, extra]);
  }

  const extraButtons = extras && extras.options.length > 0 && !mode && (
    <Box role="group" aria-label={t('battle.roll.extras')}>
      <Typography sx={{ fontWeight: 700 }}>{t('battle.roll.extras')}</Typography>
      <Typography variant="body2" component="div" color="text.secondary" sx={{ mb: 0.75, lineHeight: 1.3 }}>{t('battle.roll.extrasHelp')}</Typography>
      <Box sx={{ display: 'grid', gap: 0.5 }}>
        {extras.options.map((extra) => {
          const { key, value } = extraModifier(battleValues, extra);
          return (
            <ToggleButton key={extra} value={extra} selected={extras.chosen.includes(extra)} onChange={() => changeExtra(extra)} sx={{ justifyContent: 'space-between', gap: 1, px: 1.25, py: 0.75, fontSize: '1rem', textTransform: 'none' }}>
              <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <GameIcon icon={key} sx={{ fontSize: 22 }} />
                {extras.chosen.includes(extra) && <CheckIcon aria-hidden sx={{ fontSize: 20 }} />}
                {t(`battle.roll.extra.${extra}`)}
              </Box>
              <Box component="span" sx={{ fontWeight: 700, color: value > 0 ? 'success.main' : 'error.main' }}>{formatModifier(value)}</Box>
            </ToggleButton>
          );
        })}
      </Box>
    </Box>
  );

  const explained = groupsOf(dice).filter(({ die }) => die.parts || die.impact);

  const diceOf = (indexes: number[]) => (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {indexes.map((index) => {
        const value = values[index];
        const die = dice[index]!;
        const outcome = value === undefined ? undefined : outcomeOf(die, value);
        const Mark = outcome && MARKS[outcome];
        const old = before[index]?.length ? t('battle.roll.before', { values: before[index].join(', ') }) : undefined;
        const state = [value ?? t('battle.roll.empty'), outcome && t(`battle.roll.outcome.${outcome}`), old].filter(Boolean).join(', ');
        const isPressed = mode === 'manual' ? index === current : chosen.includes(index);
        const face = <DieFace value={value} size={dice.length > MANY ? 34 : 48} isFaint={outcome === 'fail'} label={mode && isOfPlayer(index) ? undefined : state} />;
        return (
          <Box key={index} sx={{ display: 'grid', justifyItems: 'center', alignContent: 'start', gap: 0.25 }}>
            {mode && isOfPlayer(index) ? (
              <ButtonBase
                aria-label={t('battle.roll.die', { number: index + 1, state })}
                aria-pressed={isPressed}
                onClick={() => (mode === 'manual' ? setCurrent(index) : toggle(index))}
                sx={{ borderRadius: 1.5, outline: isPressed ? '3px solid' : 'none', outlineColor: 'info.main', outlineOffset: 1 }}
              >
                {face}
              </ButtonBase>
            ) : face}
            {Mark && <Mark aria-hidden sx={{ fontSize: 16, color: outcome === 'fail' ? 'text.secondary' : 'text.primary' }} />}
            {value !== undefined && (die.isD3 || (die.bonus ?? 0) !== 0) && <Typography variant="body2" sx={{ fontWeight: 600 }}>{`= ${worthOf(die, value)}`}</Typography>}
            {old && <Typography variant="caption" color="text.secondary">{old}</Typography>}
          </Box>
        );
      })}
    </Box>
  );

  return (
    <Dialog open fullWidth transitionDuration={0} maxWidth={explained.length > 0 || modes ? 'lg' : 'sm'} aria-labelledby="roll-title" onClose={() => (roll ? canCancel && onCancel() : onEnd())} onKeyDown={handleKey}>
      <DialogTitle id="roll-title">{detail ?? (roll && t(`battle.roll.title.${roll.request.kind}`))}</DialogTitle>
      {effects && (
        <Box sx={{ px: 3, pb: 1.5 }}>
          <AttackStages effects={effects} rolled={done.map(({ request }) => request.kind)} current={roll?.request.kind} />
        </Box>
      )}
      <DialogContent sx={effects && { pt: '4px !important' }}>
        <Box sx={{ display: 'grid', columnGap: 3, rowGap: 2, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: explained.length > 0 ? 'minmax(0, 1fr) 320px' : 'minmax(0, 1fr)' } }}>
          <Box>
            {modes && <FireModes {...modes} onChange={mode ? undefined : modes.onChange} />}
            {cover && <CoverPicker {...cover} onChange={mode ? undefined : cover.onChange} />}
            <Box component="ol" aria-label={t('battle.roll.flow')} sx={{ m: 0, p: 0, listStyle: 'none' }}>
              <RollFlow battle={battle} steps={done} />
              {roll && (
                <FlowStep number={done.length + 1} title={t(`battle.roll.title.${roll.request.kind}`)} stage={openedStage(done, done.length, roll.request.kind)} isCurrent>
                  <KeptInView when={mode ?? (done.length > 0 ? 'later' : undefined)}>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>{t(`battle.roll.help.${roll.request.kind}`)}</Typography>
                    <Box sx={{ display: 'grid', gap: 1.5, p: 0.5 }}>
                      {groupsOf(dice).map(({ die, indexes }) => (
                        <Box key={indexes[0]} role="group" aria-label={dieName(battle, die, t)}>
                          <Typography sx={{ fontWeight: 600, mb: 0.5 }}>{dieName(battle, die, t)}</Typography>
                          <RollFigures kind={roll.request.kind} die={die} />
                          {diceOf(indexes)}
                        </Box>
                      ))}
                    </Box>
                    {mode === 'manual' && (
                      <Box sx={{ mt: 2, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
                        <Typography variant="body2" sx={{ mb: 1 }}>{t('battle.roll.choose', { number: current + 1, total: dice.length })}</Typography>
                        <Box ref={facesRef} role="group" aria-label={t('battle.roll.faces')} sx={{ display: 'flex', gap: 1 }}>
                          {FACES.map((value) => (
                            <ButtonBase key={value} aria-label={String(value)} onClick={() => enter(value)} sx={{ borderRadius: 1.5 }}>
                              <DieFace value={value} size={40} />
                            </ButtonBase>
                          ))}
                        </Box>
                      </Box>
                    )}
                    {mode === 'random' && dice.length - (computerDice?.size ?? 0) > 1 && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{t('battle.roll.chooseAgain')}</Typography>}
                    <Typography role="status" sx={{ mt: 1, minHeight: '1.5em', fontWeight: 600 }}>
                      {isComplete && rollSummary(dice, values as number[], t)}
                    </Typography>
                  </KeptInView>
                </FlowStep>
              )}
              {!roll && results && (
                <FlowStep number={done.length + 1} title={t('battle.roll.result')} isCurrent>
                  <KeptInView when="end">
                    {results.map((text, index) => <Typography key={index} sx={{ mt: 0.5 }}>{text}</Typography>)}
                  </KeptInView>
                </FlowStep>
              )}
            </Box>
          </Box>
          {explained.length > 0 && (
            // In its own column, so that it is seen from the start however long the attack is.
            <Box sx={{ display: 'grid', gap: 1.5, position: { sm: 'sticky' }, top: 0 }}>
              {explained.map(({ die, indexes }) => (
                <Box key={indexes[0]} sx={{ display: 'grid', gap: 1.5 }}>
                  {explained.length > 1 && <Typography variant="h6" component="h3">{t('battle.roll.dice', { numbers: indexes.map((index) => index + 1).join(', ') })}</Typography>}
                  <RollModifiers die={die} />
                </Box>
              ))}
              {extraButtons}
            </Box>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        {canCancel && <Button onClick={onCancel} sx={{ mr: 'auto' }}>{t('common.cancel')}</Button>}
        {roll && mode !== 'random' && (
          <Button
            autoFocus
            variant={mode ? 'outlined' : 'contained'}
            startIcon={<CasinoIcon />}
            onClick={() => {
              setValues(roll.random);
              setMode('random');
            }}
          >
            {t('battle.roll.random')}
          </Button>
        )}
        {roll && !mode && <Button variant="outlined"
            onClick={() => {
              setValues(dice.map((_, index) => (isOfPlayer(index) ? undefined : roll.random[index])));
              setCurrent([...dice.keys()].find(isOfPlayer) ?? 0);
              setMode('manual');
            }}
          >{t('battle.roll.manual')}</Button>}
        {mode === 'random' && (
          <Button variant="outlined" startIcon={<ReplayIcon />} onClick={repeat}>
            {chosen.length > 0 ? t('battle.roll.reroll', { count: chosen.length }) : t('battle.roll.rerollAll')}
          </Button>
        )}
        {roll && mode && (
          <Button ref={continueRef} variant="contained" disabled={!isComplete} onClick={() => onDone({ request: roll.request, values: values as number[], before })}>
            {t('battle.roll.continue')}
          </Button>
        )}
        {!roll && <Button autoFocus variant="contained" onClick={onEnd}>{t(hasNext ? 'battle.roll.nextWeapon' : 'battle.roll.close')}</Button>}
      </DialogActions>
    </Dialog>
  );
}
