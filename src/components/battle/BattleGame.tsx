/**
 * BattleGame - the table of a battle and everything the players can do on it. It only sends orders: the rules are in
 * src/domain/battle.
 */
import FlagIcon from '@mui/icons-material/Flag';
import RotateLeftIcon from '@mui/icons-material/RotateLeft';
import RotateRightIcon from '@mui/icons-material/RotateRight';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import UndoIcon from '@mui/icons-material/Undo';
import { Alert, Box, Button, IconButton, Link, MenuItem, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography, useTheme } from '@mui/material';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules as rules, battleValues } from '../../data/battle';
import { canShootSomething } from '../../domain/battle/fire';
import { distanceBetween, isInfantry, isPlaced, paceProblem, planMove, placeProblem, profileOf, walk } from '../../domain/battle/field';
import { freeSpot, isWaiting } from '../../domain/battle/force';
import { enemyOf, follows, roundOf } from '../../domain/battle/orders';
import { ACTIONS, isRefusal, type Battle, type BattleUnit, type Order, type Refusal, type Side } from '../../domain/battle/types';
import type { Point } from '../../domain/map/types';
import { useReach } from '../../hooks/useReach';
import { PACES, type Pace } from '../../domain/types';
import { eventText, formatDistance, reasonText, sideName, stateTexts, unitName } from '../../utils/battleText';
import ConfirmDialog from '../common/ConfirmDialog';
import MapDrawing from '../maps/MapDrawing';
import ZoomFrame, { ZoomButtons } from '../maps/ZoomFrame';
import BattleLog from './BattleLog';
import BattleUnits from './BattleUnits';
import FirePanel, { type WeaponChoice } from './FirePanel';
import NatoSymbol from '../symbols/NatoSymbol';
import Reach from './Reach';
import ReservePanel from './ReservePanel';
import UnitRoster from './UnitRoster';
import UnitRules from './UnitRules';

const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
const TURN = 15;
const MARGIN = 1.5;
/** A click that trembles a little does not move anything. */
const MIN_DRAG_PIXELS = 3;
/** A unit that is dropped closer than this to its place, in inches, does not move. */
const MIN_MOVE = 0.5;

const round = (value: number) => Math.round(value * 10) / 10;

interface Props {
  battle: Battle;
  onChange: (battle: Battle) => void;
  /** Without it, the battle is only shown. */
  isPlayable: boolean;
}

/** Units that can still do something in the phase. Checking a shot against every enemy takes a while. */
function pendingUnits(battle: Battle): ReadonlySet<string> {
  const canAct = (unit: BattleUnit) => {
    switch (battle.phase) {
      case 'deployment':
        return !battle.deploying && isWaiting(unit);
      case 'movement':
        return !unit.pace && !PACES.every((pace) => paceProblem(rules, unit, pace));
      case 'actions':
        return !unit.action;
      case 'combat':
        return canShootSomething(battle, rules, unit);
      default:
        return false;
    }
  };
  return new Set(battle.units.filter((unit) => unit.side === battle.active && unit.status === 'ready' && canAct(unit)).map(({ id }) => id));
}

export default function BattleGame({ battle, onChange, isPlayable }: Props) {
  const { t } = useTranslation();
  const { colours, palette } = useTheme();
  const [past, setPast] = useState<Battle[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [targetId, setTargetId] = useState<string>();
  const [pace, setPace] = useState<Pace>('tactical');
  const [path, setPath] = useState<Point[]>([]);
  const [choices, setChoices] = useState<Record<string, WeaponChoice>>({});
  const [problem, setProblem] = useState<string>();
  const [announcement, setAnnouncement] = useState('');
  const [zoom, setZoom] = useState(1);
  const [isConceding, setIsConceding] = useState(false);
  /** Where a unit is being dragged. */
  const [ghost, setGhost] = useState<{ id: string; at: Point; screen: Point }>();
  const drag = useRef<{ id: string; screen: Point; hasMoved: boolean; isCancelled?: boolean }>(undefined);
  /** The browser also sends a click to a card that has been dragged. */
  const ignoresClick = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const { phase, active, reaction } = battle;
  const isOver = phase === 'finished';
  const canPlay = isPlayable && !isOver;
  const deciding = reaction ? enemyOf(active) : active;
  const pending = useMemo(() => (canPlay && !battle.reaction ? pendingUnits(battle) : new Set<string>()), [battle, canPlay]);

  const watcher = reaction?.watchers.find(({ unit }) => unit === selectedId) ?? reaction?.watchers[0];
  const selected = battle.units.find(({ id }) => id === (watcher?.unit ?? selectedId));
  /** The chosen unit, when its player can give it orders. */
  const own = canPlay && !reaction && selected?.side === active && selected.status === 'ready' ? selected : undefined;
  const mover = phase === 'movement' && own && isPlaced(own) && !own.pace ? own : undefined;
  const moverPace = mover && paceProblem(rules, mover, pace) ? PACES.find((other) => !paceProblem(rules, mover, other)) : pace;
  const isOnMap = ({ x, y }: Point) => x >= 0 && y >= 0 && x <= battle.map.width && y <= battle.map.height;
  const reach = useReach(battle, mover, moverPace);
  /** The path that is shown: that of the unit being dragged, or the one that has been traced. */
  const draft = mover && ghost ? ((isOnMap(ghost.at) && reach?.routeTo(ghost.at)) || []) : path;
  const plan = mover && moverPace && draft.length > 0 ? planMove(battle, rules, mover, moverPace, draft) : undefined;
  const trace = mover && moverPace && draft.length > 0 ? walk(battle, rules, mover, moverPace, draft) : undefined;

  // What had the focus may have gone with the last order, and the keys have to keep working.
  const shownBattle = useRef(battle);
  useEffect(() => {
    if (shownBattle.current === battle) return;
    shownBattle.current = battle;
    if (document.activeElement === document.body) frameRef.current?.focus({ preventScroll: true });
  }, [battle]);

  const say = (refusal: Refusal) => {
    setProblem(reasonText(refusal, t));
    setAnnouncement(reasonText(refusal, t));
  };
  const clearDraft = () => {
    setPath([]);
    setProblem(undefined);
  };

  function play(order: Order): boolean {
    const next = follows(battle, order, rules);
    if (isRefusal(next)) {
      say(next);
      return false;
    }
    // What has been rolled cannot be undone, and neither can a decision of the other player.
    const canGoBack = next.dice === battle.dice && next.active === battle.active && next.phase !== 'finished';
    setPast(!canGoBack ? [] : battle.reaction ? past : [...past, battle]);
    clearDraft();
    const news = next.log.slice(battle.log.length).map((event) => eventText(event, next, t));
    if (next.active !== active) news.push(sideName(next, next.active, t));
    if (next.phase !== phase) news.push(t(`battle.phase.${next.phase}`));
    setAnnouncement(news.join(' '));
    if (next.active !== active || (phase === 'deployment' && order.type === 'next')) {
      setSelectedId(undefined);
      setTargetId(undefined);
    } else if (next.units.find(({ id }) => id === targetId)?.status !== 'ready') setTargetId(undefined);
    onChange(next);
    return true;
  }

  function undo() {
    const last = past[past.length - 1];
    if (!last || reaction) return;
    setPast(past.slice(0, -1));
    clearDraft();
    onChange(last);
  }

  function select(id: string) {
    const unit = battle.units.find((candidate) => candidate.id === id);
    if (!unit) return;
    if (reaction) {
      if (reaction.watchers.some((candidate) => candidate.unit === id)) setSelectedId(id);
      return;
    }
    if (phase === 'combat' && own && unit.side !== active && unit.status === 'ready') {
      setTargetId(id);
      return;
    }
    if (id === selectedId) return;
    clearDraft();
    setSelectedId(id);
  }

  function selectNext() {
    const ids = battle.units.map(({ id }) => id).filter((id) => pending.has(id));
    if (ids.length === 0) return;
    const order = battle.units.map(({ id }) => id);
    const next = ids.find((id) => order.indexOf(id) > order.indexOf(selectedId ?? '')) ?? ids[0]!;
    clearDraft();
    setSelectedId(next);
    const unit = battle.units.find(({ id }) => id === next)!;
    setAnnouncement([unitName(unit), ...stateTexts(unit, battle, t)].join('. '));
  }

  const place = (unit: BattleUnit, at: Point) => play({ type: 'place', unit: unit.id, at: { x: round(at.x), y: round(at.y) }, angle: unit.angle });

  const refuseMove = () => {
    setProblem(t('battle.move.outside'));
    setAnnouncement(t('battle.move.outside'));
  };

  /** Traces the way to a place of the zone. */
  function traceTo(point: Point) {
    const route = reach?.routeTo({ x: round(point.x), y: round(point.y) });
    clearDraft();
    if (route) setPath(route);
    else refuseMove();
  }

  /** Leaves a dragged unit where it can go. Back at its place, or out of the table, nothing happens. */
  function dropMover(point: Point) {
    if (!mover || !moverPace || !isOnMap(point) || distanceBetween(point, mover.at) < MIN_MOVE) return;
    const route = reach?.routeTo({ x: round(point.x), y: round(point.y) });
    if (route) play({ type: 'move', unit: mover.id, pace: moverPace, path: route });
    else refuseMove();
  }

  /** Adds a point to the path, in a straight line. What was beyond the reach of the unit is changed instead. */
  function addPoint(point: Point) {
    setProblem(undefined);
    const kept = trace?.stoppedBy ? path.slice(0, -1) : path;
    setPath([...kept, { x: round(point.x), y: round(point.y) }]);
  }

  function nudge(delta: Point) {
    if (!own) return;
    if (phase === 'deployment') {
      const from = own.at ?? freeSpot(battle, rules, own);
      if (!from) return;
      const to = own.at ? { x: from.x + delta.x, y: from.y + delta.y } : from;
      if (place(own, to)) setAnnouncement(t('battle.move.position', { name: unitName(own), x: round(to.x), y: round(to.y) }));
    } else if (mover) {
      const last = trace?.end ?? mover.at;
      const to = {
        x: round(Math.min(battle.map.width, Math.max(0, last.x + delta.x))),
        y: round(Math.min(battle.map.height, Math.max(0, last.y + delta.y))),
      };
      const next = [...path.slice(0, -1), to];
      setProblem(undefined);
      setPath(next);
      const { distance, end } = walk(battle, rules, mover, moverPace ?? pace, next);
      setAnnouncement(`${t('battle.move.position', { name: unitName(mover), x: round(end.x), y: round(end.y) })}. ${formatDistance(distance)}"`);
    }
  }

  function turn(by: number) {
    if (!own || isInfantry(own, rules)) return;
    const angle = own.angle + by;
    if (phase === 'movement') play({ type: 'turn', unit: own.id, angle });
    else if (phase === 'deployment' && own.at) play({ type: 'place', unit: own.id, at: own.at, angle: (angle + 360) % 360 });
  }

  const chooseZone = (zone: Side) => play({ type: 'chooseZone', zone });
  const autoPlace = () => play({ type: 'autoPlace', unit: own && isWaiting(own) ? own.id : undefined });
  const move = () => mover && moverPace && path.length > 0 && play({ type: 'move', unit: mover.id, pace: moverPace, path });

  function handleKey(event: KeyboardEvent) {
    // Menus and dialogs also send their keys here, although they are elsewhere on the page.
    if (!canPlay || (event.target as Element).closest('input, textarea, [role="combobox"], [role="listbox"], [role="dialog"], [role="alertdialog"]')) return;
    const key = event.key.toLowerCase();
    const isCommand = event.ctrlKey || event.metaKey;
    const act = (action: () => void) => {
      event.preventDefault();
      action();
    };
    if (isCommand && key === 'z') act(undo);
    else if (isCommand || event.altKey || reaction) return;
    else if (ARROWS[event.key] && own && (phase === 'deployment' || mover)) act(() => nudge(ARROWS[event.key]!));
    else if (key === 'n') act(selectNext);
    else if (key === 'p' && trace) act(() => setPath([...path.slice(0, -1), trace.end, trace.end]));
    else if (key === 'm') act(() => (phase === 'deployment' ? play({ type: 'next' }) : move()));
    else if (key === 'r') act(() => turn(event.shiftKey ? -TURN : TURN));
    else if (event.key === 'Escape') act(() => (ghost ? stopDrag() : path.length > 0 ? clearDraft() : setSelectedId(undefined)));
  }

  /** Position of the pointer on the table, in inches. */
  function pointOf(event: MouseEvent): Point {
    const matrix = svgRef.current?.getScreenCTM()?.inverse();
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix ?? undefined);
    return { x, y };
  }
  const unitUnder = (event: MouseEvent) =>
    (event.target as Element).closest('[data-part^="unit:"]')?.getAttribute('data-part')?.slice('unit:'.length);

  function startDrag(id: string, event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id, screen: { x: event.clientX, y: event.clientY }, hasMoved: false };
  }

  function cancelDrag() {
    drag.current = undefined;
    setGhost(undefined);
  }

  /** Until the button is released, the pointer does nothing more. */
  function stopDrag() {
    if (drag.current) drag.current.isCancelled = true;
    setGhost(undefined);
  }

  /** From the list, the end is not a click on the table. Out of the table, nothing happens. */
  function endReserveDrag(event: PointerEvent) {
    const dragged = drag.current;
    cancelDrag();
    if (!dragged?.hasMoved) return;
    ignoresClick.current = true;
    setTimeout(() => {
      ignoresClick.current = false;
    });
    const unit = battle.units.find(({ id }) => id === dragged.id);
    const at = pointOf(event);
    if (dragged.isCancelled || !unit || !isOnMap(at)) return;
    if (place(unit, at)) setSelectedId(unit.id);
  }

  function handleDown(event: PointerEvent<SVGSVGElement>) {
    drag.current = undefined;
    const id = unitUnder(event);
    const unit = battle.units.find((candidate) => candidate.id === id);
    if (!canPlay || reaction || event.button !== 0 || event.pointerType !== 'mouse' || !unit) return;
    const canDrag = phase === 'movement' ? pending.has(unit.id) : phase === 'deployment' && unit.id === battle.deploying;
    if (!canDrag) return;
    startDrag(unit.id, event);
    select(unit.id);
  }

  function handleMove(event: PointerEvent) {
    const { current } = drag;
    if (!current || current.isCancelled) return;
    if (!current.hasMoved && Math.hypot(event.clientX - current.screen.x, event.clientY - current.screen.y) < MIN_DRAG_PIXELS) return;
    if (!current.hasMoved && phase === 'movement') clearDraft();
    current.hasMoved = true;
    setGhost({ id: current.id, at: pointOf(event), screen: { x: event.clientX, y: event.clientY } });
  }

  function handleClick(event: MouseEvent) {
    const dragged = drag.current;
    drag.current = undefined;
    setGhost(undefined);
    if (dragged?.isCancelled) return;
    if (dragged?.hasMoved && phase === 'movement') {
      dropMover(pointOf(event));
      return;
    }
    if (dragged?.hasMoved) {
      const unit = battle.units.find(({ id }) => id === dragged.id);
      if (unit) place(unit, pointOf(event));
      return;
    }
    const id = unitUnder(event);
    if (dragged) return;
    if (canPlay && phase === 'zone') {
      const { x, y } = pointOf(event);
      const zone = battle.map.zones.findIndex((area) => x >= area.x && y >= area.y && x <= area.x + area.width && y <= area.y + area.height);
      if (zone >= 0) chooseZone(zone === 0 ? 0 : 1);
    } else if (id) select(id);
    else if (mover && event.shiftKey) addPoint(pointOf(event));
    else if (mover) traceTo(pointOf(event));
    else if (own && phase === 'deployment') place(own, pointOf(event));
  }

  const ghostUnit = ghost && battle.units.find(({ id }) => id === ghost.id);
  const ghostProblem = ghostUnit && (phase === 'movement' ? !plan || isRefusal(plan) : placeProblem(battle, rules, ghostUnit, ghost.at, ghostUnit.angle));
  const shown = ghost && isOnMap(ghost.at) ? { ...battle, units: battle.units.map((unit) => (unit.id === ghost.id ? { ...unit, at: ghost.at } : unit)) } : battle;
  const target = battle.units.find(({ id }) => id === (reaction?.target ?? (phase === 'combat' ? targetId : undefined)));
  const aimedAt = watcher?.at ?? target?.at;
  const { map } = battle;

  const orderPanel = () => {
    if (phase === 'initiative') return <Typography>{t('battle.hint.initiative')}</Typography>;
    if (phase === 'zone' && canPlay) {
      const [a, b] = map.zones.map(({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 })) as [Point, Point];
      const isUpright = Math.abs(a.y - b.y) >= Math.abs(a.x - b.x);
      const isFirstBefore = isUpright ? a.y <= b.y : a.x <= b.x;
      const places = isUpright ? ['top', 'bottom'] : ['left', 'right'];
      return (
        <Stack spacing={1.5}>
          <Typography variant="h5" component="h2">{sideName(battle, active, t)}</Typography>
          <Typography>{t('battle.hint.zone')}</Typography>
          {([0, 1] as const).map((zone) => (
            <Button key={zone} variant="outlined" onClick={() => chooseZone(zone)}>
              {t('battle.zone.choose', { number: zone + 1, place: t(`battle.zone.place.${places[(zone === 0) === isFirstBefore ? 0 : 1]}`) })}
            </Button>
          ))}
        </Stack>
      );
    }
    if (reaction && watcher && selected && isPlaced(selected)) {
      return (
        <Alert severity="warning" icon={false} role="alert" sx={{ '& .MuiAlert-message': { width: '100%' } }}>
          <Typography variant="h5" component="h2">{t('battle.watch.title', { side: sideName(battle, deciding, t) })}</Typography>
          <Typography sx={{ mb: 1.5 }}>{t('battle.watch.text', { target: target && unitName(target) })}</Typography>
          <TextField select fullWidth size="small" label={t('battle.watch.unit')} value={watcher.unit} onChange={(event) => setSelectedId(event.target.value)} sx={{ mb: 1.5 }}>
            {reaction.watchers.map(({ unit: id }) => (
              <MenuItem key={id} value={id}>{unitName(battle.units.find((unit) => unit.id === id)!)}</MenuItem>
            ))}
          </TextField>
          <FirePanel
            battle={battle}
            unit={selected}
            choice={choices[selected.id]}
            onChoose={(choice) => setChoices({ ...choices, [selected.id]: choice })}
            onTarget={() => undefined}
            onShoot={(choice) => play({ type: 'react', unit: selected.id, ...choice })}
            watch={{ target: reaction.target, at: watcher.at }}
          />
          <Button variant="outlined" onClick={() => play({ type: 'pass' })} sx={{ mt: 1.5 }}>{t('battle.watch.pass')}</Button>
        </Alert>
      );
    }
    if (!selected) return <Typography color="text.secondary">{t('battle.units.none')}</Typography>;
    const turnButtons = own && !isInfantry(own, rules) && own.at && (phase === 'movement' || own.id === battle.deploying) && (
      <Box>
        <IconButton aria-label={t('battle.turnLeft')} title={t('battle.turnLeft')} onClick={() => turn(-TURN)}><RotateLeftIcon /></IconButton>
        <IconButton aria-label={t('battle.turnRight')} title={t('battle.turnRight')} onClick={() => turn(TURN)}><RotateRightIcon /></IconButton>
      </Box>
    );
    return (
      <Stack spacing={1.5}>
        <Box>
          <Typography variant="h5" component="h2">{unitName(selected)}</Typography>
          <Typography variant="body2" color="text.secondary">{[t(`battle.side.${selected.side}`), ...stateTexts(selected, battle, t)].join('. ')}</Typography>
          {/* In another tab, so that the path or the target being chosen are not lost. */}
          <Link href={`/units/${encodeURIComponent(selected.unitId)}`} target="_blank" rel="noreferrer" variant="body2" aria-label={t('battle.units.profileNewTab', { name: unitName(selected) })}>
            {t('battle.units.profile')}
          </Link>
        </Box>

        {own && phase === 'deployment' && !own.at && (
          <Box><Button variant="outlined" onClick={autoPlace}>{t('battle.deploy.place')}</Button></Box>
        )}

        {mover && moverPace && (
          <>
            <ToggleButtonGroup exclusive fullWidth size="small" aria-label={t('battle.move.pace')} value={moverPace} onChange={(_, value: Pace | null) => value && setPace(value)}>
              {PACES.map((value) => {
                const refusal = paceProblem(rules, mover, value);
                return (
                  <ToggleButton key={value} value={value} disabled={refusal !== undefined}>{t(`units.detail.movement.${value}`)}</ToggleButton>
                );
              })}
            </ToggleButtonGroup>
            {paceProblem(rules, mover, 'dash') && <Typography variant="body2" color="text.secondary">{t(`battle.reason.${paceProblem(rules, mover, 'dash')}`)}</Typography>}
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
              <Button variant="contained" disabled={!plan || isRefusal(plan) || ghost !== undefined} onClick={move}>{t('battle.move.do')}</Button>
              <Button disabled={path.length === 0} onClick={clearDraft}>{t('battle.move.clear')}</Button>
            </Stack>
          </>
        )}
        {own && phase === 'movement' && !own.pace && !moverPace && <Typography variant="body2">{t('battle.reason.immobile')}</Typography>}
        {turnButtons}

        {own && phase === 'actions' && ACTIONS.map((action) => {
          const refusal = follows(battle, { type: 'act', unit: own.id, action }, rules);
          return (
            <Box key={action}>
              <Button variant="outlined" size="small" disabled={isRefusal(refusal)} onClick={() => play({ type: 'act', unit: own.id, action })}>
                {t(`battle.action.${action}`)}
              </Button>
              <Typography variant="body2" color="text.secondary">
                {isRefusal(refusal) ? reasonText(refusal, t) : t(`battle.actionHelp.${action}`, { aim: battleValues.aim, watch: battleValues.watch })}
              </Typography>
            </Box>
          );
        })}

        {own && phase === 'combat' && isPlaced(own) && (
          <FirePanel
            battle={battle}
            unit={own}
            choice={choices[own.id]}
            onChoose={(choice) => setChoices({ ...choices, [own.id]: choice })}
            targetId={targetId}
            onTarget={setTargetId}
            onShoot={(choice, id) => play({ type: 'shoot', unit: own.id, ...choice, target: id })}
          />
        )}
      </Stack>
    );
  };

  const line = (points: Point[]) => points.map(({ x, y }) => `${x},${y}`).join(' ');
  return (
    <Box onKeyDown={handleKey}>
      {!isOver && (
        <Paper sx={{ p: 1.5, mb: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ flex: '1 1 300px', minWidth: 0 }}>
            <Typography variant="h5" component="h2" sx={{ overflowWrap: 'anywhere' }}>
              {[battle.playerTurn > 0 && t('battle.turnOf', { turn: roundOf(battle), total: battleValues.turns }), t(`battle.phase.${phase}`), phase !== 'initiative' && sideName(battle, active, t)].filter(Boolean).join(' · ')}
            </Typography>
            {isPlayable && <Typography variant="body2" color="text.secondary">{t(`battle.hint.${phase}`)}</Typography>}
          </Box>
          {isPlayable && (
            <>
              {phase !== 'zone' && (
                <Button
                  variant={pending.size === 0 ? 'contained' : 'outlined'}
                  disabled={reaction !== undefined || (phase === 'deployment' && pending.size > 0)}
                  onClick={() => play({ type: 'next' })}
                >
                  {t(`battle.next.${phase}`)}
                </Button>
              )}
            </>
          )}
        </Paper>
      )}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 320px' }, gap: 2, alignItems: 'start' }}>
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          <Paper sx={{ p: 1 }}>
            <Box role="group" aria-label={t('maps.editor.tools')} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
              {canPlay && (
                <>
                  <IconButton aria-label={t('battle.undo')} title={t('battle.undo')} disabled={past.length === 0 || reaction !== undefined} onClick={undo}><UndoIcon /></IconButton>
                  <IconButton aria-label={t('battle.units.next')} title={t('battle.units.next')} disabled={pending.size === 0} onClick={selectNext}><SkipNextIcon /></IconButton>
                </>
              )}
              <ZoomButtons zoom={zoom} onChange={setZoom} />
              {canPlay && phase !== 'initiative' && <Button size="small" startIcon={<FlagIcon />} onClick={() => setIsConceding(true)} sx={{ ml: 'auto' }}>{t('battle.concede')}</Button>}
            </Box>
            <ZoomFrame ref={frameRef} zoom={zoom} ratio={(map.width + 2 * MARGIN) / (map.height + 2 * MARGIN)} label={t('battle.table')}>
              <MapDrawing
                ref={svgRef}
                map={map}
                label={map.name}
                zoneNames={phase === 'initiative' || phase === 'zone' ? ['1', '2'] : undefined}
                margin={MARGIN}
                onPointerDown={handleDown}
                onPointerMove={handleMove}
                onPointerCancel={cancelDrag}
                onClick={handleClick}
                style={{ userSelect: 'none' }}
              >
                {reach && <Reach reach={reach} />}
                {ghost && mover && <circle cx={mover.at.x} cy={mover.at.y} r={1.3} fill="none" stroke={colours.muted} strokeWidth={0.2} strokeDasharray="0.5 0.35" pointerEvents="none" />}
                {trace && (
                  <g pointerEvents="none">
                    <polyline points={line(trace.steps)} fill="none" stroke={colours.sand} strokeWidth={0.3} />
                    <circle cx={trace.end.x} cy={trace.end.y} r={1.3} fill="none" stroke={plan && isRefusal(plan) ? palette.primary.main : colours.sand} strokeWidth={0.3} />
                    {plan && isRefusal(plan) && (
                      <path d={`M${trace.end.x - 0.9} ${trace.end.y - 0.9}l1.8 1.8m0 -1.8l-1.8 1.8`} stroke={palette.primary.main} strokeWidth={0.3} />
                    )}
                  </g>
                )}
                {(own || reaction) && selected?.at && aimedAt && (phase === 'combat' || reaction) && (
                  <g pointerEvents="none">
                    <line x1={selected.at.x} y1={selected.at.y} x2={aimedAt.x} y2={aimedAt.y} stroke={palette.primary.main} strokeWidth={0.2} strokeDasharray="0.8 0.5" />
                    {reaction && <circle cx={aimedAt.x} cy={aimedAt.y} r={0.7} fill="none" stroke={palette.primary.main} strokeWidth={0.3} />}
                  </g>
                )}
                <BattleUnits battle={shown} selectedId={selected?.id} targetId={target?.id} pending={pending} />
                {ghost && ghostProblem && isOnMap(ghost.at) && (
                  <path d={`M${ghost.at.x - 1.6} ${ghost.at.y - 1.6}l3.2 3.2m0 -3.2l-3.2 3.2`} stroke={palette.primary.main} strokeWidth={0.4} pointerEvents="none" />
                )}
              </MapDrawing>
            </ZoomFrame>
            {canPlay && <Typography variant="body2" color="text.secondary" sx={{ mt: 1, px: 1 }}>{t('battle.keys')}</Typography>}
          </Paper>
        </Stack>

        <Stack spacing={2} sx={{ minWidth: 0 }}>
          {phase === 'deployment' && canPlay && (
            <ReservePanel
              battle={battle}
              selectedId={selected?.id}
              onSelect={(id) => !ignoresClick.current && select(id)}
              onDragStart={startDrag}
              onDragMove={handleMove}
              onDragEnd={endReserveDrag}
              onDragCancel={cancelDrag}
              onAuto={autoPlace}
              onAll={() => play({ type: 'placeAll' })}
            />
          )}
          <Paper sx={{ p: 2 }}>
            {problem && <Alert severity="warning" sx={{ mb: 1.5 }}>{problem}</Alert>}
            {orderPanel()}
          </Paper>
          {selected && phase !== 'initiative' && phase !== 'zone' && <UnitRules unit={profileOf(selected, rules)} />}
          <UnitRoster battle={battle} selectedId={selected?.id} pending={pending} onSelect={select} />
          <BattleLog battle={battle} />
        </Stack>
      </Box>

      <Box aria-live="polite" data-testid="announcement" sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>
        {announcement}
      </Box>
      {ghost && ghostUnit && !isOnMap(ghost.at) && (
        <Box sx={{ position: 'fixed', left: ghost.screen.x, top: ghost.screen.y, transform: 'translate(-50%, -50%)', pointerEvents: 'none', zIndex: 'tooltip', bgcolor: colours.ground, display: 'flex' }}>
          <NatoSymbol symbol={profileOf(ghostUnit, rules).type} width={42} />
        </Box>
      )}
      {isConceding && (
        <ConfirmDialog
          title={t('battle.concedeTitle')}
          text={t('battle.concedeText', { side: sideName(battle, deciding, t) })}
          confirmLabel={t('battle.concede')}
          onConfirm={() => play({ type: 'concede' })}
          onClose={() => setIsConceding(false)}
        />
      )}
    </Box>
  );
}
