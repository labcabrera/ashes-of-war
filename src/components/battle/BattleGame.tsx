/**
 * BattleGame - the table of a battle and everything the players can do on it. It only sends orders: the rules are in
 * src/domain/battle.
 */
import { Alert, Box, Button, Paper, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules as rules } from '../../data/battle';
import { aimAt, aimsOf, isFullWith, nextShot, type Aims } from '../../domain/battle/aims';
import { coverChoices, effectRolls, extrasFor, isPeople, saveFor, canShootSomething, fireModes, firingProblem, planShot, weaponsOf } from '../../domain/battle/fire';
import { RollNeeded, type DieRequest, type RollRequest } from '../../domain/battle/dice';
import { lastMove } from '../../domain/battle/history';
import { bearing, coverOf, distanceBetween, isPlaced, paceProblem, planMove, placeProblem, profileOf, walk } from '../../domain/battle/field';
import { freeSpot, isWaiting } from '../../domain/battle/force';
import { simplestOrder, viewOf } from '../../domain/battle/opponent/decide';
import { enemyOf, followsWith } from '../../domain/battle/orders';
import { computerOf, computerSideOf, handOver, rollerOf } from '../../domain/battle/players';
import { isRefusal, type Battle, type BattleUnit, type Cover, type Extra, type Order, type Refusal, type Side } from '../../domain/battle/types';
import { COVERS, type Point } from '../../domain/map/types';
import { useComputer } from '../../hooks/useComputer';
import { useDisplaySettings } from '../../hooks/useDisplaySettings';
import { useReach } from '../../hooks/useReach';
import { PACES, type Pace } from '../../domain/types';
import { attackTexts, eventText, formatDistance, reasonText, sideName, stateTexts, unitName } from '../../utils/battleText';
import ConfirmDialog from '../common/ConfirmDialog';
import type { MapCamera } from '../maps/MapFrame';
import UnitImage from '../units/UnitImage';
import BattleBar from './BattleBar';
import BattleLog from './BattleLog';
import BattleTable from './BattleTable';
import ReservePanel from './ReservePanel';
import ComputerControls from './ComputerControls';
import RollDialog from './RollDialog';
import type { RolledStep } from './RollFlow';
import TableTools, { DRAWER_WIDTH, TableDrawer, TOOLS_WIDTH, type Drawer } from './TableTools';
import TargetList from './TargetList';
import { ActionOrders, MoveOrders, TurnButtons, WatchOrders } from './UnitOrders';
import UnitPanel, { UnitState, type Corner } from './UnitPanel';
import UnitRoster from './UnitRoster';
import UnitRules from './UnitRules';
import WeaponList from './WeaponList';

/** The cover chosen for a target is the same for the rest of the weapons that shoot at it. */
const withCoverOf = (order: Order, following: Order): Order =>
  (order.type === 'shoot' && following.type === 'shoot' && order.target === following.target ? { ...following, cover: order.cover } : following);

/** The cover chosen for a shot goes on with the next weapon, unless it would leave it without any chance. */
function followingOrder(battle: Battle, order: Order, following: Order): Order {
  const covered = withCoverOf(order, following);
  return isRefusal(followsWith(battle, covered, rules, [])) ? following : covered;
}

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
  /** An order of the computer, which cannot be left nor changed. */
  isByComputer?: boolean;
}

const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
const TURN = 15;
/** A click that trembles a little does not move anything. */
const MIN_DRAG_PIXELS = 3;
/** A unit that is dropped closer than this to its place, in inches, does not move. */
const MIN_MOVE = 0.5;

/** Lines about what the computer has just done. */
const MOST_NEWS = 4;

const round = (value: number) => Math.round(value * 10) / 10;

interface Props {
  battle: Battle;
  onChange: (battle: Battle) => void;
  /** With it, the battle fills its place. Without it, it is only shown, on a small screen. */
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
  const { breakpoints, colours } = useTheme();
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
  /** What the computer has just done, on the table and in words. */
  const [mark, setMark] = useState<{ unit: string; target?: string }>();
  const [news, setNews] = useState<string[]>([]);
  const [isDeployingAll, setIsDeployingAll] = useState(false);
  const [isConceding, setIsConceding] = useState(false);
  const [drawer, setDrawer] = useState<Drawer>();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  /** Where a unit that is being turned looks, by its front or by its back. */
  const [turning, setTurning] = useState<{ id: string; angle: number; by: 'front' | 'behind' }>();
  /** Where a unit is being dragged. */
  const [ghost, setGhost] = useState<{ id: string; at: Point; screen: Point }>();
  const drag = useRef<{ id: string; screen: Point; hasMoved: boolean; isCancelled?: boolean; turnsBy?: 'front' | 'behind' }>(undefined);
  /** The browser also sends a click to a card that has been dragged. */
  const ignoresClick = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const camera = useRef<MapCamera>(null);

  const { phase, active, reaction } = battle;
  const isOver = phase === 'finished';
  const deciding = reaction ? enemyOf(active) : active;
  /** The dice of the initiative are always asked for by a person. */
  const computer = isPlayable && !isOver && phase !== 'initiative' ? computerOf(battle, deciding) : undefined;
  const computerSide = computerSideOf(battle);
  const isAgainstComputer = computerSide !== undefined && computerOf(battle, computerSide) !== undefined;
  /** A person decides now. */
  const canPlay = isPlayable && !isOver && !computer;
  const answering = computer ? undefined : reaction;
  const pending = useMemo(() => (canPlay && !battle.reaction ? pendingUnits(battle) : new Set<string>()), [battle, canPlay]);

  const watcher = answering?.watchers.find(({ unit }) => unit === selectedId) ?? answering?.watchers[0];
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
    if (document.activeElement === document.body) camera.current?.focus();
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

  const { computerSpeed } = useDisplaySettings();
  const opponent = useComputer({
    battle,
    level: rolling || isConceding ? undefined : computer?.level,
    speed: computerSpeed,
    onOrder: (order) => {
      const at = 'unit' in order && battle.units.find(({ id }) => id === order.unit)?.at;
      if (at) camera.current?.reveal(at);
      carryOut({ from: battle, order, done: [], isByComputer: true });
    },
  });

  const isRolledByComputer = ({ from, order }: Pick<Rolling, 'from' | 'order'>, { kind }: RollRequest, die: DieRequest) =>
    computerOf(from, rollerOf(from, order, kind, die)) !== undefined;

  /** Follows an order. When it needs dice, a dialog asks for them and the order goes on with their results. */
  function carryOut(step: Pick<Rolling, 'from' | 'order' | 'done' | 'shooter' | 'isByComputer'>): boolean {
    const { from, order, shooter: shooterId, isByComputer } = step;
    let { done } = step;
    const follow = () => followsWith(from, order, rules, done.map(({ values }) => values));
    let next = follow();
    // The computer rolls its own dice without asking.
    while (next instanceof RollNeeded && next.request.dice.every((die) => isRolledByComputer(step, (next as RollNeeded).request, die))) {
      done = [...done, { request: next.request, values: next.random, before: [] }];
      next = follow();
    }
    if (next instanceof RollNeeded) {
      setRolling({ ...step, done, roll: next });
      return true;
    }
    setRolling(undefined);
    if (isRefusal(next)) {
      const simplest = simplestOrder(viewOf(from));
      if (isByComputer && JSON.stringify(simplest) !== JSON.stringify(order)) return carryOut({ from, order: simplest, done: [], isByComputer });
      say(next);
      return false;
    }
    accept(next, from, order.type === 'next', isByComputer);
    if (isByComputer) setMark('unit' in order && order.unit !== undefined && order.type !== 'turn' ? { unit: order.unit, target: order.type === 'shoot' ? order.target : order.type === 'react' ? from.reaction?.target : undefined } : undefined);
    // Without dice of a person, the turn of the computer goes on.
    const isWatched = !isByComputer || done.some(({ request }) => request.dice.some((die) => !isRolledByComputer(step, request, die)));
    const following = shooterId && nextShot(next, rules, shooterId, aims[shooterId] ?? {});
    // The attack is already saved: what is left is to read what it has done.
    if (isWatched && (order.type === 'shoot' || order.type === 'react')) {
      setRolling({
        from,
        order,
        done,
        shooter: shooterId,
        isByComputer,
        results: attackTexts(next.log.slice(from.log.length), next, t),
        following: following ? { from: next, order: followingOrder(next, order, following) } : undefined,
      });
    }
    return true;
  }

  function accept(next: Battle, from: Battle, isNext: boolean, isByComputer = false) {
    // What has been rolled cannot be undone, and neither can a decision of the other player.
    const canGoBack = next.dice === from.dice && next.playerTurn === from.playerTurn && next.active === from.active && next.phase !== 'finished';
    setPast(!canGoBack || isByComputer ? [] : from.reaction ? past : [...past, from]);
    clearDraft();
    const news = next.log.slice(from.log.length).map((event) => eventText(event, next, t));
    if (next.active !== active) news.push(sideName(next, next.active, t));
    if (next.phase !== phase) news.push(t(`battle.phase.${next.phase}`));
    setAnnouncement(news.join(' '));
    setNews(isByComputer ? news : []);
    const isNewTurn = next.active !== active || next.playerTurn !== battle.playerTurn;
    if (isNewTurn || (phase === 'deployment' && isNext)) setSelectedId(undefined);
    if (isNewTurn || next.phase !== phase) {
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

  /** Against the computer, it is always the person who concedes. */
  const conceding = isAgainstComputer ? enemyOf(computerSide) : deciding;

  /** Takes over the side of the computer, or gives it back. */
  function changeHands() {
    setPast([]);
    setMark(undefined);
    clearDraft();
    deselect();
    setIsDeployingAll(false);
    const next = handOver(battle);
    setAnnouncement(sideName(next, computerSide!, t));
    onChange(next);
  }

  // Against the computer, the units of the player are placed one by one, since the computer places its own between them.
  const deployNext = useRef(() => {});
  useEffect(() => {
    deployNext.current = () => {
      if (phase !== 'deployment') setIsDeployingAll(false);
      else if (!battle.deploying) play({ type: 'autoPlace' });
      // The last one is confirmed by the player, so that the battle does not start by surprise.
      else if (battle.units.some(isWaiting)) play({ type: 'next' });
      else setIsDeployingAll(false);
    };
  });
  useEffect(() => {
    if (isDeployingAll && canPlay) deployNext.current();
  }, [isDeployingAll, canPlay, battle]);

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
    if (answering) {
      if (answering.watchers.some((candidate) => candidate.unit === id)) setSelectedId(id);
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

  /** From the list, a unit may be out of what is seen of the table. */
  function selectInList(id: string) {
    const at = battle.units.find((unit) => unit.id === id)?.at;
    if (at) camera.current?.reveal(at);
    select(id);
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
  function attackOf({ from, order, roll, done, shooter: shooterId, isByComputer }: Rolling) {
    if (order.type !== 'shoot' && order.type !== 'react') return undefined;
    const target = from.units.find(({ id }) => id === (order.type === 'shoot' ? order.target : from.reaction?.target));
    const firing = from.units.find(({ id }) => id === order.unit);
    const carried = firing && weaponsOf(firing, rules)[order.weapon];
    const profile = carried && rules.weapons.get(carried.id)?.profiles.find(({ id }) => id === order.profile);
    const weapon = carried && rules.weapons.get(carried.id);
    if (!firing || !isPlaced(firing) || !target || !isPlaced(target) || !weapon || !profile) return undefined;
    const isFirst = roll !== undefined && done.length === 0 && !isByComputer;
    const at = order.type === 'react' ? from.reaction?.watchers.find(({ unit }) => unit === order.unit)?.at : undefined;
    const isFull = order.type === 'shoot' && order.isFull;
    /** The change of an order that leaves the shot without any chance is not made. */
    const isPossible = (changed: Partial<typeof order>) => !isRefusal(followsWith(from, { ...order, ...changed } as Order, rules, []));
    const change = (changed: Partial<typeof order>) => {
      if (isPossible(changed)) carryOut({ from, order: { ...order, ...changed } as Order, done, shooter: shooterId });
    };
    const shotText = t('battle.roll.shot', { weapon: weapon.name, target: unitName(target), distance: formatDistance(distanceBetween(firing.at, at ?? target.at)) });
    return {
      detail: isByComputer ? t('battle.computer.shoots', { shot: shotText }) : shotText,
      modes: {
        weapon, target, at, from: firing.at, chosen: order.profile,
        modes: fireModes(from, rules, firing, { weapon: order.weapon, target, at, isWatch: order.type === 'react', extras: order.extras, cover: order.cover, isFull }),
        onChange: isFirst ? (profile: string) => change({ profile }) : undefined,
      },
      cover: {
        choices: coverChoices(from, rules, target, firing.at, weapon, profile, at),
        onTable: coverOf(from, rules, target, firing.at, at),
        chosen: order.cover,
        hasSaves: isPeople(target, rules),
        impossible: isFirst ? COVERS.filter((cover) => !isPossible({ cover })) : [],
        onChange: isFirst ? (cover?: Cover) => change({ cover }) : undefined,
      },
      effects: effectRolls(target, profile, rules, saveFor(from, rules, target, firing.at, profile, at, order.cover) !== undefined),
      // The first roll of the attack is the only one that they change.
      extras: isFirst ? {
        options: extrasFor(roll.request.dice[0]?.parts ?? [], target, rules)
          .filter((extra) => order.extras?.includes(extra) || isPossible({ extras: [...(order.extras ?? []), extra] })),
        chosen: order.extras ?? [],
        onChange: (extras: Extra[]) => change({ extras }),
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
    const unit = battle.units.find(({ id }) => id === next)!;
    if (unit.at) camera.current?.reveal(unit.at);
    setSelectedId(next);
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
    if (!isPlayable || (event.target as Element).closest('input, textarea, [role="combobox"], [role="listbox"], [role="dialog"][aria-modal], [role="alertdialog"]')) return;
    const key = event.key.toLowerCase();
    const isCommand = event.ctrlKey || event.metaKey;
    const act = (action: () => void) => {
      event.preventDefault();
      action();
    };
    if (canPlay && isCommand && key === 'z') act(undo);
    else if (isCommand || event.altKey) return;
    else if (computer && key === 'p') act(opponent.togglePause);
    else if (computer && key === 'n') act(opponent.step);
    else if (!canPlay || reaction) {
      if (camera.current?.followKey(event.key)) event.preventDefault();
    } else if (ARROWS[event.key] && own && (phase === 'deployment' || mover)) act(() => nudge(ARROWS[event.key]!));
    else if (key === 'n') act(selectNext);
    else if (key === 'p' && trace) act(() => setPath([...path.slice(0, -1), trace.end, trace.end]));
    else if (key === 'm') act(() => (phase === 'deployment' ? play({ type: 'next' }) : move()));
    else if (key === 'r') act(() => turn(event.shiftKey ? -TURN : TURN));
    else if (event.key === 'Escape') act(() => (ghost || turning ? stopDrag() : path.length > 0 ? clearDraft() : weapon !== undefined ? setWeapon(undefined) : selected ? setSelectedId(undefined) : setDrawer(undefined)));
    else if (camera.current?.followKey(event.key)) event.preventDefault();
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
    else if (!answering) deselect();
  }

  const ghostUnit = ghost && battle.units.find(({ id }) => id === ghost.id);
  const ghostProblem = ghostUnit && !mover && placeProblem(battle, rules, ghostUnit, ghost.at, ghostUnit.angle);
  /** A unit that moves stays where it would end. One that is deployed follows the pointer. */
  const ghostAt = ghost && (mover ? (trace?.end ?? mover.at) : isOnMap(ghost.at) ? ghost.at : undefined);
  const changed = ghost && ghostAt ? { id: ghost.id, at: ghostAt, ...(trace && { angle: bearing(trace.steps[trace.steps.length - 2] ?? trace.end, trace.end) }) } : turning && { id: turning.id, angle: turning.angle };
  const shown = changed ? { ...battle, units: battle.units.map((unit) => (unit.id === changed.id ? { ...unit, ...changed } : unit)) } : battle;
  const shooter = own && phase === 'combat' && isPlaced(own) && !firingProblem(battle, own) ? own : undefined;
  const weapons = shooter ? aimsOf(battle, rules, shooter, aims[shooter.id] ?? {}) : [];
  const chosen = weapons.find(({ index, problem: reason }) => index === weapon && !reason);
  const targetIds = new Set(reaction ? [reaction.target] : weapons.flatMap(({ target: aimed }) => aimed?.id ?? []));
  const inRange = new Set(shooter && chosen
    ? battle.units.filter(isPlaced).filter((enemy) => enemy.side !== shooter.side && chosen.profiles.some((profile) =>
      !isRefusal(planShot(battle, rules, shooter, { weapon: chosen.index, profile: profile.id, target: enemy })))).map(({ id }) => id)
    : []);
  const isDeploying = phase === 'deployment' && isPlayable;

  /** The corner of the table where a panel hides less: above all not its unit, and then its enemies. */
  function placeFor(size: { width: number; height: number }): Corner {
    const matrix = svgRef.current?.getScreenCTM();
    const room = svgRef.current?.closest('[data-table]')?.getBoundingClientRect();
    if (!matrix || !room) return { top: 8, right: 8 };
    const unitSize = 2 * Math.abs(matrix.a);
    const units = battle.units.filter(isPlaced).map(({ id, side, at }) => {
      const { x, y } = new DOMPoint(at.x, at.y).matrixTransform(matrix);
      return { x: x - room.left, y: y - room.top, weight: id === selected?.id ? 1000 : side === selected?.side ? 1 : 3 };
    });
    const right = drawer ? DRAWER_WIDTH + 16 : 8;
    const places = (['right', 'left'] as const).flatMap((side) => (['top', 'bottom'] as const).map((end) => {
      const left = side === 'left' ? TOOLS_WIDTH + 4 : room.width - right - size.width;
      const top = end === 'top' ? 8 : room.height - 8 - size.height;
      const cost = units.reduce((total, { x, y, weight }) => {
        const isHidden = x > left - unitSize && x < left + size.width + unitSize && y > top - unitSize && y < top + size.height + unitSize;
        return total + (isHidden ? weight : 0);
      }, 0);
      return { place: { [side]: side === 'left' ? left : right, [end]: 8 }, cost };
    }));
    return places.sort((a, b) => a.cost - b.cost)[0]!.place;
  }

  const orders = own && (
    <>
      {phase === 'deployment' && !own.at && <Box><Button variant="outlined" onClick={autoPlace}>{t('battle.deploy.place')}</Button></Box>}
      {mover && moverPace && (
        <MoveOrders
          mover={mover}
          pace={moverPace}
          trace={trace}
          plan={plan}
          hasPath={path.length > 0}
          isDragging={ghost !== undefined}
          onPace={setPace}
          onMove={move}
          onClear={clearDraft}
        />
      )}
      {phase === 'movement' && !own.pace && !moverPace && <Typography variant="body2">{t('battle.reason.immobile')}</Typography>}
      {turner && <TurnButtons onTurn={(direction) => turn(direction * TURN)} />}
      {phase === 'actions' && <ActionOrders battle={battle} unit={own} onOrder={play} />}
      {phase === 'combat' && firingProblem(battle, own) && <Typography>{reasonText(firingProblem(battle, own)!, t)}</Typography>}
      {shooter && weapons.length === 0 && <Typography color="text.secondary">{t('battle.fire.noWeapons')}</Typography>}
      {shooter && weapons.length > 0 && (
        <WeaponList
          weapons={weapons}
          chosen={chosen?.index}
          fullFire={isFullWith(battle, rules, shooter, aims[shooter.id] ?? {}) ? rules.values.fullFire : undefined}
          onChoose={(index) => {
            setProblem(undefined);
            setWeapon(index);
          }}
          onRelease={(index) => setAims({ ...aims, [shooter.id]: { ...aims[shooter.id], [index]: {} } })}
        />
      )}
      {shooter && chosen && <TargetList battle={battle} unit={shooter} weapon={chosen.index} targetId={chosen.target?.id} isFull={isFullWith(battle, rules, shooter, aims[shooter.id] ?? {}, chosen.index)} onTarget={aim} />}
    </>
  );
  const ready = weapons.filter(({ target: aimed, shot }) => aimed && shot && !isRefusal(shot)).length;
  const panel = isPlayable && !isOver && selected && (
    <UnitPanel
      key={selected.id}
      battle={battle}
      unit={selected}
      label={unitName(selected)}
      placeFor={placeFor}
      isBesideDrawer={drawer !== undefined}
      isFaded={ghost !== undefined || turning !== undefined}
      isProfileOpen={isProfileOpen}
      onProfile={setIsProfileOpen}
      onClose={answering ? undefined : deselect}
      footer={shooter && weapons.length > 0 && (
        <Button fullWidth variant="contained" disabled={ready === 0} onClick={shootAll}>
          {ready === 0 ? t('battle.fire.shoot') : t('battle.fire.shootWith', { count: ready })}
        </Button>
      )}
    >
      {answering && watcher ? <WatchOrders battle={battle} watcher={watcher} onWatcher={setSelectedId} onOrder={play} /> : orders}
    </UnitPanel>
  );

  /** The units of a side at its edge of the table. */
  const reserveOf = (side: Side) => (
    <Box sx={{ flex: 'none', width: isWide ? 236 : 150, minHeight: 0, p: 0.5, '& > *': { maxHeight: '100%' } }}>
      <ReservePanel
        battle={battle}
        side={side}
        isComputer={computerOf(battle, side) !== undefined}
        isAgainstComputer={isAgainstComputer}
        selectedId={selected?.id}
        onSelect={(id) => !ignoresClick.current && select(id)}
        onDragStart={startDrag}
        onDragMove={handleMove}
        onDragEnd={endReserveDrag}
        onDragCancel={cancelDrag}
        onAuto={autoPlace}
        onAll={() => (isAgainstComputer ? setIsDeployingAll(true) : play({ type: 'placeAll' }))}
      />
    </Box>
  );

  const placeOf = (id?: string) => battle.units.find((unit) => unit.id === id)?.at;
  const markAt = computer && placeOf(mark?.unit);
  const table = (
    <BattleTable
      battle={battle}
      shown={shown}
      selected={selected}
      svgRef={svgRef}
      handlers={{ onPointerDown: handleDown, onPointerMove: handleMove, onPointerUp: handleUp, onPointerCancel: cancelDrag, onClick: handleClick }}
      isPlayable={isPlayable}
      camera={camera}
      canMove={() => drag.current === undefined}
      onZoom={setZoom}
      roomForTools={isDeploying ? TOOLS_WIDTH : 0}
      reach={reach}
      origin={ghost && mover?.at}
      path={trace && { trace, isValid: !plan || !isRefusal(plan) }}
      watch={answering && watcher?.at}
      mark={markAt && { unit: markAt, target: placeOf(mark?.target) }}
      isMoving={computer !== undefined}
      shooter={shooter}
      weapons={weapons}
      weapon={chosen?.index}
      turner={turner}
      turning={turning}
      isDragging={ghost !== undefined}
      undo={moved && movedAt && !ghost && !turning ? { unit: moved.unit, at: movedAt, onUndo: undoMove } : undefined}
      wrong={ghost && ghostProblem && isOnMap(ghost.at) ? ghost.at : undefined}
      targetIds={targetIds}
      inRange={inRange}
      pending={pending}
    />
  );
  const lastEvent = battle.log[battle.log.length - 1];

  return (
    <Box onKeyDown={handleKey} sx={isPlayable ? { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' } : undefined}>
      {!isOver && <BattleBar battle={battle} isPlayable={isPlayable} hasPending={pending.size > 0} onNext={() => play({ type: 'next' })} onZone={chooseZone} computer={computer && { isThinking: opponent.isThinking, controls: <ComputerControls isPaused={opponent.isPaused} onPause={opponent.togglePause} onStep={opponent.step} /> }} />}

      {isPlayable ? (
        <>
          <Box sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
            {isDeploying && reserveOf(0)}
            <Box data-table sx={{ flex: 1, minWidth: 0, position: 'relative', overflow: 'hidden' }}>
              {table}
              <TableTools
                zoom={zoom}
                camera={camera}
                drawer={drawer}
                onDrawer={setDrawer}
                play={canPlay ? {
                  canUndo: past.length > 0 && !reaction,
                  onUndo: undo,
                  hasPending: pending.size > 0,
                  onNextUnit: selectNext,
                } : undefined}
                hasObjectives={battle.objectives !== undefined}
                onConcede={isOver || phase === 'initiative' ? undefined : () => setIsConceding(true)}
                handOver={isOver || computerSide === undefined ? undefined : { isTaken: !isAgainstComputer, onChange: changeHands }}
              />
              {drawer && (
                <TableDrawer onClose={() => setDrawer(undefined)}>
                  {drawer === 'units' && <UnitRoster battle={battle} selectedId={selected?.id} pending={pending} onSelect={selectInList} isTall />}
                  {drawer === 'log' && <BattleLog battle={battle} isTall />}
                  {drawer === 'keys' && (
                    <Paper component="section" aria-label={t('battle.help')} sx={{ p: 2 }}>
                      <Typography variant="h5" component="h2" sx={{ mb: 1 }}>{t('battle.help')}</Typography>
                      <Typography variant="body2">{t('battle.keys')}</Typography>
                    </Paper>
                  )}
                </TableDrawer>
              )}
              {panel}
              {computer && news.length > 0 && (
                // It is also announced, and stays in the log.
                <Paper aria-hidden elevation={6} data-testid="computer-news" sx={{ position: 'absolute', zIndex: 2, top: 8, left: '50%', transform: 'translateX(-50%)', width: 'max-content', maxWidth: 'min(520px, 60%)', px: 1.5, py: 0.75, pointerEvents: 'none' }}>
                  {news.slice(-MOST_NEWS).map((text, index) => <Typography key={index} variant="body2">{text}</Typography>)}
                </Paper>
              )}
              {computer && opponent.hasFailed && (
                <Alert
                  severity="error"
                  action={(
                    <>
                      <Button color="inherit" size="small" onClick={opponent.retry}>{t('battle.computer.retry')}</Button>
                      <Button color="inherit" size="small" onClick={changeHands}>{t('battle.computer.takeOver')}</Button>
                    </>
                  )}
                  sx={{ position: 'absolute', zIndex: 4, bottom: 8, left: '50%', transform: 'translateX(-50%)', width: 'max-content', maxWidth: '90%' }}
                >
                  {t('battle.computer.failed')}
                </Alert>
              )}
              {problem && (
                <Alert
                  severity="warning"
                  onClose={() => setProblem(undefined)}
                  sx={{ position: 'absolute', zIndex: 4, bottom: 8, left: '50%', transform: 'translateX(-50%)', width: 'max-content', maxWidth: 'min(420px, 90%)' }}
                >
                  {problem}
                </Alert>
              )}
            </Box>
            {isDeploying && reserveOf(1)}
          </Box>
          <Paper square component="section" aria-label={t('battle.lastEvent')} sx={{ flex: 'none', px: 1.5, py: 0.25 }}>
            <Typography variant="body2" color="text.secondary" noWrap title={lastEvent && eventText(lastEvent, battle, t)}>
              {lastEvent ? eventText(lastEvent, battle, t) : t('battle.log.empty')}
            </Typography>
          </Paper>
        </>
      ) : (
        <Stack spacing={1.5} sx={{ mt: 1.5 }}>
          <Paper sx={{ p: 1 }}>{table}</Paper>
          {selected && (
            <Paper sx={{ p: 2 }}>
              <Typography variant="h5" component="h2" sx={{ mb: 1 }}>{unitName(selected)}</Typography>
              <UnitState battle={battle} unit={selected} />
              <UnitRules unit={profileOf(selected, rules)} />
            </Paper>
          )}
          <UnitRoster battle={battle} selectedId={selected?.id} pending={pending} onSelect={select} />
          <BattleLog battle={battle} />
        </Stack>
      )}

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
          computerDice={rolling.roll && new Set(rolling.roll.request.dice.flatMap((die, index) => (isRolledByComputer(rolling, rolling.roll!.request, die) ? [index] : [])))}
          onCancel={rolling.done.length === 0 && !rolling.isByComputer ? () => setRolling(undefined) : undefined}
        />
      )}
      {isConceding && (
        <ConfirmDialog
          title={t('battle.concedeTitle')}
          text={t('battle.concedeText', { side: sideName(battle, conceding, t) })}
          confirmLabel={t('battle.concede')}
          onConfirm={() => play({ type: 'concede', side: conceding })}
          onClose={() => setIsConceding(false)}
        />
      )}
    </Box>
  );
}
