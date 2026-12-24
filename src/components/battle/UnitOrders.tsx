/**
 * UnitOrders - what the chosen unit can be told to do in the current phase. It only sends orders.
 */
import RotateLeftIcon from '@mui/icons-material/RotateLeft';
import RotateRightIcon from '@mui/icons-material/RotateRight';
import { Alert, Box, Button, IconButton, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { battleRules as rules, battleValues } from '../../data/battle';
import { isPlaced, paceProblem, type Placed, type planMove, type walk } from '../../domain/battle/field';
import { enemyOf, follows } from '../../domain/battle/orders';
import { ACTIONS, isRefusal, type Battle, type BattleUnit, type Order } from '../../domain/battle/types';
import { PACES, type Pace } from '../../domain/types';
import { formatDistance, reasonText, sideName, unitName } from '../../utils/battleText';
import WatchPanel from './WatchPanel';

interface MoveProps {
  mover: Placed;
  pace: Pace;
  trace?: ReturnType<typeof walk>;
  plan?: ReturnType<typeof planMove>;
  hasPath: boolean;
  isDragging: boolean;
  onPace: (pace: Pace) => void;
  onMove: () => void;
  onClear: () => void;
}

export function MoveOrders({ mover, pace, trace, plan, hasPath, isDragging, onPace, onMove, onClear }: MoveProps) {
  const { t } = useTranslation();
  const dashProblem = paceProblem(rules, mover, 'dash');
  return (
    <>
      <ToggleButtonGroup exclusive fullWidth size="small" aria-label={t('battle.move.pace')} value={pace} onChange={(_, value: Pace | null) => value && onPace(value)}>
        {PACES.map((value) => (
          <ToggleButton key={value} value={value} disabled={paceProblem(rules, mover, value) !== undefined}>{t(`units.detail.movement.${value}`)}</ToggleButton>
        ))}
      </ToggleButtonGroup>
      {dashProblem && <Typography variant="body2" color="text.secondary">{t(`battle.reason.${dashProblem}`)}</Typography>}
      {trace && plan && (
        <Box>
          <Typography>
            {t('battle.move.distance', { distance: formatDistance(trace.distance), used: Math.round(trace.used * 100) })}
            {trace.stoppedBy && ` ${t(`battle.move.stopped.${trace.stoppedBy}`)}`}
          </Typography>
          {isRefusal(plan) && <Typography>{reasonText(plan, t)}</Typography>}
        </Box>
      )}
      <Stack direction="row" spacing={1}>
        <Button variant="contained" disabled={!plan || isRefusal(plan) || isDragging} onClick={onMove}>{t('battle.move.do')}</Button>
        <Button disabled={!hasPath} onClick={onClear}>{t('battle.move.clear')}</Button>
      </Stack>
    </>
  );
}

export function TurnButtons({ onTurn }: { onTurn: (direction: -1 | 1) => void }) {
  const { t } = useTranslation();
  return (
    <Box>
      <IconButton aria-label={t('battle.turnLeft')} title={t('battle.turnLeft')} onClick={() => onTurn(-1)}><RotateLeftIcon /></IconButton>
      <IconButton aria-label={t('battle.turnRight')} title={t('battle.turnRight')} onClick={() => onTurn(1)}><RotateRightIcon /></IconButton>
    </Box>
  );
}

export function ActionOrders({ battle, unit, onOrder }: { battle: Battle; unit: BattleUnit; onOrder: (order: Order) => void }) {
  const { t } = useTranslation();
  return ACTIONS.map((action) => {
    const order = { type: 'act', unit: unit.id, action } as const;
    const refusal = follows(battle, order, rules);
    return (
      <Box key={action}>
        <Button variant="outlined" size="small" disabled={isRefusal(refusal)} onClick={() => onOrder(order)}>{t(`battle.action.${action}`)}</Button>
        <Typography variant="body2" color="text.secondary">
          {isRefusal(refusal) ? reasonText(refusal, t) : t(`battle.actionHelp.${action}`, { aim: battleValues.aim, watch: battleValues.watch })}
        </Typography>
      </Box>
    );
  });
}

interface WatchProps {
  battle: Battle;
  watcher: NonNullable<Battle['reaction']>['watchers'][number];
  onWatcher: (id: string) => void;
  onOrder: (order: Order) => void;
}

/** The player of a unit on watch decides whether it shoots. */
export function WatchOrders({ battle, watcher, onWatcher, onOrder }: WatchProps) {
  const { t } = useTranslation();
  const unitOf = (id?: string) => battle.units.find((unit) => unit.id === id);
  const reaction = battle.reaction!;
  const [unit, target] = [unitOf(watcher.unit), unitOf(reaction.target)];
  if (!unit || !isPlaced(unit)) return null;
  return (
    <Alert severity="warning" icon={false} role="alert" sx={{ '& .MuiAlert-message': { width: '100%' } }}>
      <Typography variant="h6" component="h3">{t('battle.watch.title', { side: sideName(battle, enemyOf(battle.active), t) })}</Typography>
      <Typography sx={{ mb: 1.5 }}>{t('battle.watch.text', { target: target && unitName(target) })}</Typography>
      <TextField select fullWidth size="small" label={t('battle.watch.unit')} value={watcher.unit} onChange={(event) => onWatcher(event.target.value)} sx={{ mb: 1.5 }}>
        {reaction.watchers.map(({ unit: id }) => <MenuItem key={id} value={id}>{unitName(unitOf(id)!)}</MenuItem>)}
      </TextField>
      {target && isPlaced(target) && (
        <WatchPanel key={unit.id} battle={battle} unit={unit} target={target} at={watcher.at} onShoot={(weapon, profile) => onOrder({ type: 'react', unit: unit.id, weapon, profile })} />
      )}
      <Button variant="outlined" onClick={() => onOrder({ type: 'pass' })} sx={{ mt: 1.5 }}>{t('battle.watch.pass')}</Button>
    </Alert>
  );
}
