/**
 * BattleGame - the table of a battle and everything the players can do on it. It only sends orders: the rules are in
 * src/domain/battle.
 */
import FlagIcon from '@mui/icons-material/Flag';
import RotateLeftIcon from '@mui/icons-material/RotateLeft';
import RotateRightIcon from '@mui/icons-material/RotateRight';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CropLandscapeIcon from '@mui/icons-material/CropLandscape';
import PhotoIcon from '@mui/icons-material/PhotoOutlined';
import UndoIcon from '@mui/icons-material/Undo';
import { Alert, Box, Button, IconButton, Link, MenuItem, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery, useTheme } from '@mui/material';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules as rules, battleValues } from '../../data/battle';
import { aimAt, aimsOf, nextShot, type Aims } from '../../domain/battle/aims';
import { effectRolls, extrasFor, saveFor, canShootSomething, fireModes, firingProblem, planShot, weaponsOf } from '../../domain/battle/fire';
import { RollNeeded } from '../../domain/battle/dice';
import { lastMove } from '../../domain/battle/history';
import { bearing, distanceBetween, isPlaced, paceProblem, planMove, placeProblem, profileOf, walk } from '../../domain/battle/field';
import { freeSpot, isWaiting } from '../../domain/battle/force';
import { enemyOf, follows, followsWith, roundOf } from '../../domain/battle/orders';
import { ACTIONS, isRefusal, type Battle, type BattleUnit, type Extra, type Order, type Refusal, type Side } from '../../domain/battle/types';
import type { Point } from '../../domain/map/types';
import { useReach } from '../../hooks/useReach';
import { PACES, type Pace } from '../../domain/types';
import { attackTexts, eventText, formatDistance, reasonText, sideName, stateTexts, unitName } from '../../utils/battleText';
import { useDisplaySettings } from '../../hooks/useDisplaySettings';
import ConfirmDialog from '../common/ConfirmDialog';
import PageLink from '../common/PageLink';
import MapDrawing from '../maps/MapDrawing';
import ZoomFrame, { ZoomButtons } from '../maps/ZoomFrame';
import BattleLog from './BattleLog';
import BattleUnits from './BattleUnits';
import UnitImage from '../units/UnitImage';
import PhaseSteps from './PhaseSteps';
import Reach from './Reach';
import ReservePanel from './ReservePanel';
import RollDialog from './RollDialog';
import type { RolledStep } from './RollFlow';
import TargetList from './TargetList';
import TurnHandle, { handleOf } from './TurnHandle';
import UndoMove from './UndoMove';
import UnitRoster from './UnitRoster';
import UnitRules from './UnitRules';
import WatchPanel from './WatchPanel';
import WeaponsDialog, { type Corner } from './WeaponsDialog';

interface Rolling {
  /** The battle before the order. */
  from: Battle;
  order: Order;
  /** The groups of dice already rolled for it. */
  done: RolledStep[];
  /** The next group, until the order ends. */
  roll?: RollNeeded;
  /** What an attack has done, shown before going on. */
  results?: string[];
  /** The shot of the next weapon, once this one ends. */
  following?: { from: Battle; order: Order };
  /** The unit that goes on with the rest of its weapons. */
  shooter?: string;
}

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
  const { breakpoints, colours, palette } = useTheme();
  const { battleView, setBattleView } = useDisplaySettings();
  /** With less room, the weapons go under the table instead of over it. */
  const isWide = useMediaQuery(breakpoints.up('lg'));
  const [past, setPast] = useState<Battle[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  /** Targets given to the weapons of each unit in this phase, and the weapon that waits for one. */
  const [aims, setAims] = useState<Record<string, Aims>>({});
  const [weapon, setWeapon] = useState<number>();
  const [pace, setPace] = useState<Pace>('tactical');
  const [path, setPath] = useState<Point[]>([]);
  const [problem, setProblem] = useState<string>();
  const [announcement, setAnnouncement] = useState('');
  const [zoom, setZoom] = useState(1);
  /** An order that waits for its dice. */
  const [rolling, setRolling] = useState<Rolling>();
  const [isConceding, setIsConceding] = useState(false);
  /** Where a unit is being dragged. */
  /** Where a unit that is being turned looks, by its front or by its back. */
  const [turning, setTurning] = useState<{ id: string; angle: number; by: 'front' | 'behind' }>();
  const [ghost, setGhost] = useState<{ id: string; at: Point; screen: Point }>();
  const drag = useRef<{ id: string; screen: Point; hasMoved: boolean; isCancelled?: boolean; turnsBy?: 'front' | 'behind' }>(undefined);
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
  const draft = mover && ghost ? (reach?.towards(ghost.at) ?? []) : path;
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

  const play = (order: Order) => carryOut({ from: battle, order, done: [] });

  /** Follows an order. When it needs dice, a dialog asks for them and the order goes on with their results. */
  function carryOut(step: Pick<Rolling, 'from' | 'order' | 'done' | 'shooter'>): boolean {
    const { from, order, done, shooter: shooterId } = step;
    const next = followsWith(from, order, rules, done.map(({ values }) => values));
    if (next instanceof RollNeeded) {
      setRolling({ ...step, roll: next });
      return true;
    }
    setRolling(undefined);
    if (isRefusal(next)) {
      say(next);
      return false;
    }
    accept(next, from, order.type === 'next');
    const following = shooterId && nextShot(next, rules, shooterId, aims[shooterId] ?? {});
    // The attack is already saved: what is left is to read what it has done.
    if (order.type === 'shoot' || order.type === 'react') {
      setRolling({
        from,
        order,
        done,
        shooter: shooterId,
        results: attackTexts(next.log.slice(from.log.length), next, t),
        following: following ? { from: next, order: following } : undefined,
      });
    }
    return true;
  }

  function accept(next: Battle, from: Battle, isNext: boolean) {
    // What has been rolled cannot be undone, and neither can a decision of the other player.
    const canGoBack = next.dice === from.dice && next.active === from.active && next.phase !== 'finished';
    setPast(!canGoBack ? [] : from.reaction ? past : [...past, from]);
    clearDraft();
    const news = next.log.slice(from.log.length).map((event) => eventText(event, next, t));
    if (next.active !== active) news.push(sideName(next, next.active, t));
    if (next.phase !== phase) news.push(t(`battle.phase.${next.phase}`));
    setAnnouncement(news.join(' '));
    if (next.active !== active || (phase === 'deployment' && isNext)) setSelectedId(undefined);
    if (next.active !== active || next.phase !== phase) {
      setAims({});
      setWeapon(undefined);
    }
    onChange(next);
  }

  function undo() {
    const last = past[past.length - 1];
    if (!last || reaction) return;
    setPast(past.slice(0, -1));
    clearDraft();
    onChange(last);
  }

  /** The last movement, while it can be undone. */
  const moved = canPlay ? lastMove(past, battle) : undefined;
  const movedAt = battle.units.find(({ id }) => id === moved?.unit)?.at;

  function undoMove() {
    if (!moved) return;
    setPast(moved.history);
    clearDraft();
    setSelectedId(moved.unit);
    setAnnouncement(t('battle.undone', { unit: unitName(moved.before.units.find(({ id }) => id === moved.unit)!) }));
    onChange(moved.before);
  }

  /** The targets given to the weapons are kept. */
  function deselect() {
    clearDraft();
    setWeapon(undefined);
    setSelectedId(undefined);
  }

  function select(id: string) {
    const unit = battle.units.find((candidate) => candidate.id === id);
    if (!unit) return;
    if (reaction) {
      if (reaction.watchers.some((candidate) => candidate.unit === id)) setSelectedId(id);
      return;
    }
    if (phase === 'combat' && own && unit.side !== active && unit.status === 'ready') {
      aim(id);
      return;
    }
    if (id === selectedId) return;
    clearDraft();
    setWeapon(undefined);
    setSelectedId(id);
  }

  /** Gives a target to the chosen weapon. */
  function aim(id: string) {
    const target = battle.units.find((unit) => unit.id === id);
    if (!own || !isPlaced(own) || !target || !isPlaced(target)) return;
    if (weapon === undefined) {
      setProblem(t('battle.fire.chooseWeapon'));
      setAnnouncement(t('battle.fire.chooseWeapon'));
      return;
    }
    const next = aimAt(battle, rules, own, aims[own.id] ?? {}, weapon, target);
    if (isRefusal(next)) {
      say(next);
      return;
    }
    setProblem(undefined);
    setAims({ ...aims, [own.id]: next });
    setAnnouncement(t('battle.fire.given', { weapon: weapons.find(({ index }) => index === weapon)?.name, target: unitName(target) }));
  }

  function shootAll() {
    if (!own) return;
    const order = nextShot(battle, rules, own.id, aims[own.id] ?? {});
    if (!order) return;
    setWeapon(undefined);
    carryOut({ from: battle, order, done: [], shooter: own.id });
  }

  /** Closes the results of an attack, and goes on with the next weapon. */
  function endAttack({ following, shooter: shooterId }: Rolling) {
    setRolling(undefined);
    if (following) carryOut({ ...following, done: [], shooter: shooterId });
  }

  /** The weapon and the target of a shot that is being rolled. */
  function attackOf({ from, order, roll, done, shooter: shooterId }: Rolling) {
    if (order.type !== 'shoot' && order.type !== 'react') return undefined;
    const target = from.units.find(({ id }) => id === (order.type === 'shoot' ? order.target : from.reaction?.target));
    const firing = from.units.find(({ id }) => id === order.unit);
    const carried = firing && weaponsOf(firing, rules)[order.weapon];
    const profile = carried && rules.weapons.get(carried.id)?.profiles.find(({ id }) => id === order.profile);
    const weapon = carried && rules.weapons.get(carried.id);
    if (!firing || !isPlaced(firing) || !target || !isPlaced(target) || !weapon || !profile) return undefined;
    const isFirst = roll !== undefined && done.length === 0;
    const at = order.type === 'react' ? from.reaction?.watchers.find(({ unit }) => unit === order.unit)?.at : undefined;
    const shotDistance = formatDistance(distanceBetween(firing.at, at ?? target.at));
    return {
      detail: t('battle.roll.shot', { weapon: weapon.name, target: unitName(target), distance: shotDistance }),
      modes: {
        weapon, target, at, from: firing.at, chosen: order.profile,
        modes: fireModes(from, rules, firing, { weapon: order.weapon, target, at, isWatch: order.type === 'react', extras: order.extras }),
        onChange: isFirst ? (id: string) => void carryOut({ from, order: { ...order, profile: id }, done, shooter: shooterId }) : undefined,
      },
      effects: effectRolls(target, profile, rules, saveFor(from, rules, target, firing.at, profile, at) !== undefined),
      // The first roll of the attack is the only one that they change.
      extras: isFirst ? {
        options: extrasFor(roll.request.dice[0]?.parts ?? [], target, rules),
        chosen: order.extras ?? [],
        onChange: (extras: Extra[]) => void carryOut({ from, order: { ...order, extras }, done, shooter: shooterId }),
      } : undefined,
    };
  }

  function selectNext() {
    const ids = battle.units.map(({ id }) => id).filter((id) => pending.has(id));
    if (ids.length === 0) return;
    const order = battle.units.map(({ id }) => id);
    const next = ids.find((id) => order.indexOf(id) > order.indexOf(selectedId ?? '')) ?? ids[0]!;
    clearDraft();
    setWeapon(undefined);
    setSelectedId(next);
    const unit = battle.units.find(({ id }) => id === next)!;
    setAnnouncement([unitName(unit), ...stateTexts(unit, battle, t)].join('. '));
  }

  const place = (unit: BattleUnit, at: Point) => play({ type: 'place', unit: unit.id, at: { x: round(at.x), y: round(at.y) }, angle: unit.angle });

  const refuseMove = () => {
    setProblem(t('battle.move.outside'));
    setAnnouncement(t('battle.move.outside'));
  };

  /** Traces the way to a place, or as far as the unit can go towards it. */
  function traceTo(point: Point) {
    const route = reach?.towards(point);
    clearDraft();
    if (route) setPath(route);
    else refuseMove();
  }

  /** Leaves a dragged unit where it can go. Back at its place, nothing happens. */
  function dropMover(point: Point) {
    if (!mover || !moverPace || distanceBetween(point, mover.at) < MIN_MOVE) return;
    const route = reach?.towards(point);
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

  /** The chosen unit, when it can look at another place. */
  const turner = own && isPlaced(own) && (phase === 'movement' || own.id === battle.deploying) ? own : undefined;

  function face(angle: number) {
    if (!turner) return;
    if (phase === 'movement') play({ type: 'turn', unit: turner.id, angle });
    else play({ type: 'place', unit: turner.id, at: turner.at, angle: (angle + 360) % 360 });
  }
  const turn = (by: number) => turner && face(turner.angle + by);

  const chooseZone = (zone: Side) => play({ type: 'chooseZone', zone });
  const autoPlace = () => play({ type: 'autoPlace', unit: own && isWaiting(own) ? own.id : undefined });
  const move = () => mover && moverPace && path.length > 0 && play({ type: 'move', unit: mover.id, pace: moverPace, path });

  function handleKey(event: KeyboardEvent) {
    // Menus and dialogs also send their keys here, although they are elsewhere on the page.
    if (!canPlay || (event.target as Element).closest('input, textarea, [role="combobox"], [role="listbox"], [role="dialog"][aria-modal], [role="alertdialog"]')) return;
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
    else if (event.key === 'Escape') act(() => (ghost || turning ? stopDrag() : path.length > 0 ? clearDraft() : weapon !== undefined ? setWeapon(undefined) : setSelectedId(undefined)));
  }

  /** Position of the pointer on the table, in inches. */
  function pointOf(event: MouseEvent): Point {
    const matrix = svgRef.current?.getScreenCTM()?.inverse();
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix ?? undefined);
    return { x, y };
  }
  /** Fingers do not drag units: they press a place of the zone, and then the button. */
  const isTouch = ({ nativeEvent }: MouseEvent) => 'pointerType' in nativeEvent && nativeEvent.pointerType !== 'mouse' && nativeEvent.pointerType !== '';
  const unitUnder = (event: MouseEvent) =>
    (event.target as Element).closest('[data-part^="unit:"]')?.getAttribute('data-part')?.slice('unit:'.length);

  function startDrag(id: string, event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id, screen: { x: event.clientX, y: event.clientY }, hasMoved: false };
  }

  function cancelDrag() {
    drag.current = undefined;
    setTurning(undefined);
    setGhost(undefined);
  }

  /** Until the button is released, the pointer does nothing more. */
  function stopDrag() {
    if (drag.current) drag.current.isCancelled = true;
    setTurning(undefined);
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
    const handle = (event.target as Element).closest('[data-part^="turn:"]')?.getAttribute('data-part');
    if (handle && turner) {
      startDrag(turner.id, event);
      if (drag.current) (drag.current as { turnsBy?: string }).turnsBy = handle.slice('turn:'.length);
      return;
    }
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
    if (current.turnsBy && turner) {
      current.hasMoved = true;
      const angle = bearing(turner.at, pointOf(event)) + (current.turnsBy === 'behind' ? 180 : 0);
      setTurning({ id: current.id, angle: Math.round(angle) % 360, by: current.turnsBy });
      return;
    }
    if (!current.hasMoved && phase === 'movement') clearDraft();
    current.hasMoved = true;
    setGhost({ id: current.id, at: pointOf(event), screen: { x: event.clientX, y: event.clientY } });
  }

  /** A finger that has moved sends no click, so turning ends here. */
  function handleUp() {
    if (!turning || !drag.current) return;
    face(turning.angle);
    stopDrag();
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
    if (dragged) return;
    if ((event.target as Element).closest('[data-part="undo"]')) {
      undoMove();
      return;
    }
    const id = unitUnder(event);
    if (canPlay && phase === 'zone') {
      const { x, y } = pointOf(event);
      const zone = battle.map.zones.findIndex((area) => x >= area.x && y >= area.y && x <= area.x + area.width && y <= area.y + area.height);
      if (zone >= 0) chooseZone(zone === 0 ? 0 : 1);
    } else if (id) select(id);
    else if (mover && event.shiftKey) addPoint(pointOf(event));
    else if (mover && isTouch(event) && reach?.routeTo(pointOf(event))) traceTo(pointOf(event));
    else if (own && phase === 'deployment' && (!own.at || own.id === battle.deploying)) place(own, pointOf(event));
    else if (!reaction) deselect();
  }

  const ghostUnit = ghost && battle.units.find(({ id }) => id === ghost.id);
  const ghostProblem = ghostUnit && !mover && placeProblem(battle, rules, ghostUnit, ghost.at, ghostUnit.angle);
  /** A unit that moves stays where it would end. One that is deployed follows the pointer. */
  const ghostAt = ghost && (mover ? (trace?.end ?? mover.at) : isOnMap(ghost.at) ? ghost.at : undefined);
  const changed = ghost && ghostAt ? { id: ghost.id, at: ghostAt, ...(trace && { angle: bearing(trace.steps[trace.steps.length - 2] ?? trace.end, trace.end) }) } : turning && { id: turning.id, angle: turning.angle };
  const shown = changed ? { ...battle, units: battle.units.map((unit) => (unit.id === changed.id ? { ...unit, ...changed } : unit)) } : battle;
  const target = battle.units.find(({ id }) => id === reaction?.target);
  const { map } = battle;
  const shooter = own && phase === 'combat' && isPlaced(own) && !firingProblem(battle, own) ? own : undefined;
  const weapons = shooter ? aimsOf(battle, rules, shooter, aims[shooter.id] ?? {}) : [];
  const chosen = weapons.find(({ index, problem: reason }) => index === weapon && !reason);
  const targetIds = new Set(reaction ? [reaction.target] : weapons.flatMap(({ target: aimed }) => aimed?.id ?? []));
  const inRange = new Set(shooter && chosen
    ? battle.units.filter(isPlaced).filter((enemy) => enemy.side !== shooter.side && chosen.profiles.some((profile) =>
      !isRefusal(planShot(battle, rules, shooter, { weapon: chosen.index, profile: profile.id, target: enemy })))).map(({ id }) => id)
    : []);
  /** The corner of the table where the dialog hides less: above all not the shooter, and then its enemies. */
  const corner = (): Corner => {
    const corners = (['left', 'right'] as const).flatMap((side) => (['top', 'bottom'] as const).map((end) => {
      const hidden = battle.units.filter(isPlaced).filter(({ at }) =>
        (side === 'left' ? at.x < map.width * 0.33 : at.x > map.width * 0.67)
          && (end === 'top' ? at.y < map.height * 0.5 : at.y > map.height * 0.5));
      return { place: { [side]: 16, [end]: 56 }, cost: hidden.reduce((total, { id, side: owner }) => total + (id === shooter?.id ? 20 : owner !== shooter?.side ? 3 : 1), 0) };
    }));
    return corners.sort((a, b) => a.cost - b.cost)[0]!.place;
  };
  const weaponsDialog = shooter && (
    <WeaponsDialog
      key={shooter.id}
      name={unitName(shooter)}
      weapons={weapons}
      chosen={chosen?.index}
      onChoose={(index) => {
        setProblem(undefined);
        setWeapon(index);
      }}
      onRelease={(index) => setAims({ ...aims, [shooter.id]: { ...aims[shooter.id], [index]: {} } })}
      onShoot={shootAll}
      onClose={deselect}
      corner={isWide ? corner() : undefined}
    />
  );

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
          {target && isPlaced(target) && (
            <WatchPanel key={selected.id} battle={battle} unit={selected} target={target} at={watcher.at} onShoot={(index, profile) => play({ type: 'react', unit: selected.id, weapon: index, profile })} />
          )}
          <Button variant="outlined" onClick={() => play({ type: 'pass' })} sx={{ mt: 1.5 }}>{t('battle.watch.pass')}</Button>
        </Alert>
      );
    }
    if (!selected) return <Typography color="text.secondary">{t('battle.units.none')}</Typography>;
    const turnButtons = turner && (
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

        {own && phase === 'combat' && firingProblem(battle, own) && <Typography>{reasonText(firingProblem(battle, own)!, t)}</Typography>}
        {shooter && (chosen
          ? <TargetList battle={battle} unit={shooter} weapon={chosen.index} targetId={chosen.target?.id} onTarget={aim} />
          : <Typography color="text.secondary">{t('battle.fire.chooseWeapon')}</Typography>)}
      </Stack>
    );
  };

  const isDeploying = phase === 'deployment' && canPlay;
  const orders = (
    <Paper sx={{ p: isDeploying ? 1 : 2 }}>
      {problem && !isDeploying && <Alert severity="warning" sx={{ mb: 1.5 }}>{problem}</Alert>}
      {orderPanel()}
    </Paper>
  );
  const details = (
    <>
      {selected && phase !== 'initiative' && phase !== 'zone' && <UnitRules unit={profileOf(selected, rules)} />}
      <UnitRoster battle={battle} selectedId={selected?.id} pending={pending} onSelect={select} />
      <BattleLog battle={battle} />
    </>
  );
  /** The units of a side beside the table, with the orders under those of the one that deploys. */
  const reserveOf = (side: Side) => (
    <Stack spacing={1.5} sx={{ minWidth: 0 }}>
      <ReservePanel
        battle={battle}
        side={side}
        selectedId={selected?.id}
        onSelect={(id) => !ignoresClick.current && select(id)}
        onDragStart={startDrag}
        onDragMove={handleMove}
        onDragEnd={endReserveDrag}
        onDragCancel={cancelDrag}
        onAuto={autoPlace}
        onAll={() => play({ type: 'placeAll' })}
      />
      {side === active && orders}
    </Stack>
  );

  const line = (points: Point[]) => points.map(({ x, y }) => `${x},${y}`).join(' ');
  return (
    <Box onKeyDown={handleKey}>
      {!isOver && (
        <Paper sx={{ px: 1, py: 1, mb: 1.5, display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5, rowGap: 1 }}>
          <IconButton component={PageLink} to="/battles" aria-label={t('battle.back')} title={t('battle.back')}><ArrowBackIcon /></IconButton>
          <Box sx={{ flex: '1 1 180px', minWidth: 0 }}>
            <Typography variant="h5" component="h2" sx={{ overflowWrap: 'anywhere' }}>
              {phase === 'initiative'
                ? t('battle.phase.initiative')
                : [battle.playerTurn > 0 && t('battle.turnOf', { turn: roundOf(battle), total: battleValues.turns }), sideName(battle, active, t)].filter(Boolean).join(' · ')}
            </Typography>
            {isPlayable && <Typography variant="body2" color="text.secondary">{t(`battle.hint.${phase}`)}</Typography>}
          </Box>
          <PhaseSteps phase={phase} />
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

      <Box
        sx={{
          display: 'grid', gap: 1.5, alignItems: 'start',
          gridTemplateColumns: isDeploying
            ? { md: '150px minmax(0, 1fr) 150px', lg: '236px minmax(0, 1fr) 236px' }
            : { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 320px' },
        }}
      >
        {isDeploying && reserveOf(0)}
        <Stack spacing={1.5} sx={{ minWidth: 0 }}>
          <Paper sx={{ p: 1, position: 'relative' }}>
            {isWide && weaponsDialog}
            <Box role="group" aria-label={t('maps.editor.tools')} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
              {canPlay && (
                <>
                  <IconButton aria-label={t('battle.undo')} title={t('battle.undo')} disabled={past.length === 0 || reaction !== undefined} onClick={undo}><UndoIcon /></IconButton>
                  <IconButton aria-label={t('battle.units.next')} title={t('battle.units.next')} disabled={pending.size === 0} onClick={selectNext}><SkipNextIcon /></IconButton>
                </>
              )}
              <ZoomButtons zoom={zoom} onChange={setZoom} />
              <Button
                size="small"
                startIcon={battleView === 'photos' ? <CropLandscapeIcon /> : <PhotoIcon />}
                onClick={() => setBattleView(battleView === 'photos' ? 'symbols' : 'photos')}
              >
                {t(battleView === 'photos' ? 'battle.unitView.symbols' : 'battle.unitView.photos')}
              </Button>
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
                onPointerUp={handleUp}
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
                {reaction && watcher && selected?.at && (
                  <g pointerEvents="none">
                    <line x1={selected.at.x} y1={selected.at.y} x2={watcher.at.x} y2={watcher.at.y} stroke={palette.primary.main} strokeWidth={0.2} strokeDasharray="0.8 0.5" />
                    <circle cx={watcher.at.x} cy={watcher.at.y} r={0.7} fill="none" stroke={palette.primary.main} strokeWidth={0.3} />
                  </g>
                )}
                {shooter && weapons.map(({ index, target: aimed }) => aimed && (
                  <line
                    key={index}
                    x1={shooter.at.x}
                    y1={shooter.at.y}
                    x2={aimed.at.x}
                    y2={aimed.at.y}
                    stroke={palette.primary.main}
                    strokeWidth={index === chosen?.index ? 0.35 : 0.2}
                    strokeDasharray="0.8 0.5"
                    pointerEvents="none"
                  />
                ))}
                <BattleUnits battle={shown} view={battleView} selectedId={selected?.id} targetIds={targetIds} inRange={inRange} pending={pending} />
                {turner && !ghost && <TurnHandle at={turner.at} angle={turning?.angle ?? turner.angle} table={map} isBehind={turning && turning.by === 'behind'} />}
                {moved && movedAt && !ghost && !turning && (
                  <UndoMove
                    at={movedAt}
                    handle={turner?.id === moved.unit ? handleOf({ at: turner.at, angle: turner.angle, table: map }) : undefined}
                    table={map}
                    onUndo={undoMove}
                  />
                )}
                {ghost && ghostProblem && isOnMap(ghost.at) && (
                  <path d={`M${ghost.at.x - 1.6} ${ghost.at.y - 1.6}l3.2 3.2m0 -3.2l-3.2 3.2`} stroke={palette.primary.main} strokeWidth={0.4} pointerEvents="none" />
                )}
              </MapDrawing>
            </ZoomFrame>
            {/* The orders may be out of the screen, under the units to deploy. */}
            {problem && isDeploying && <Alert severity="warning" sx={{ mt: 1 }}>{problem}</Alert>}
            {canPlay && <Typography variant="body2" color="text.secondary" sx={{ mt: 1, px: 1 }}>{t('battle.keys')}</Typography>}
          </Paper>
          {!isWide && weaponsDialog}
          {isDeploying && details}
        </Stack>
        {isDeploying ? reserveOf(1) : <Stack spacing={1.5} sx={{ minWidth: 0 }}>{orders}{details}</Stack>}
      </Box>

      <Box aria-live="polite" data-testid="announcement" sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>
        {announcement}
      </Box>
      {ghost && ghostUnit && !mover && !isOnMap(ghost.at) && (
        <Box sx={{ position: 'fixed', left: ghost.screen.x, top: ghost.screen.y, transform: 'translate(-50%, -50%)', pointerEvents: 'none', zIndex: 'tooltip', bgcolor: colours.ground, display: 'flex' }}>
          <UnitImage unit={profileOf(ghostUnit, rules)} sx={{ width: 84, aspectRatio: '3 / 2' }} />
        </Box>
      )}
      {rolling && (
        <RollDialog
          key={`${rolling.from.dice}:${rolling.done.length}:${rolling.roll ? '' : 'end'}`}
          battle={rolling.from}
          roll={rolling.roll}
          done={rolling.done}
          results={rolling.results}
          hasNext={rolling.following !== undefined}
          {...attackOf(rolling)}
          onDone={(step) => carryOut({ ...rolling, done: [...rolling.done, step] })}
          onEnd={() => endAttack(rolling)}
          // Once something has been rolled, the order goes on to its end.
          onCancel={rolling.done.length === 0 ? () => setRolling(undefined) : undefined}
        />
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
