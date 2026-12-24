/**
 * The only way to change a battle: an order gives the next state, or the reason why it is not allowed.
 */
import type { Point } from '../map/types.ts';
import { chanceOf, diceFrom, diceRolled, RollNeeded, type Dice } from './dice.ts';
import { commandOf, distanceBetween, isGun, isInfantry, isPlaced, placeProblem, planMove, profileOf, type Placed } from './field.ts';
import { firingProblem, fullHitPoints, isOut, leastDisorder, planShot, resolveShot, type Aim, weaponsOf } from './fire.ts';
import { controlOf, lossPoints, pointsOf, turnsOf } from './objectives.ts';
import { facingEnemy, freeSpot, isWaiting, nextToPlace } from './force.ts';
import { isRefusal, MAX_DISORDER, type Battle, type BattleResult, type BattleRules, type BattleUnit, type BattleView, type Order, type Refusal, type Side } from './types.ts';

const refuse = (reason: Refusal['reason']): Refusal => ({ reason });
export const enemyOf = (side: Side): Side => (side === 0 ? 1 : 0);
/** Number of the round that both players share, from 1. */
export const roundOf = ({ playerTurn }: Pick<Battle, 'playerTurn'>) => Math.ceil(playerTurn / 2);

/** A copy that can be changed. The map is never changed. */
const draftOf = (battle: Battle): Battle => ({ ...battle, units: battle.units.map((unit) => ({ ...unit })), log: [...battle.log] });
const unitIn = (battle: Battle, id: string) => battle.units.find((unit) => unit.id === id);

/** Points and cost destroyed by each side, and who wins with the points. Battles saved without objectives are decided by the cost. */
export function resultOf(battle: BattleView, rules: BattleRules, conceded?: Side): BattleResult {
  const lostBy = (side: Side) => battle.units
    .filter((unit) => unit.side === side && (unit.status === 'destroyed' || unit.status === 'fled'))
    .reduce((total, unit) => total + profileOf(unit, rules).cost, 0);
  const destroyed: [number, number] = [lostBy(1), lostBy(0)];
  const points = battle.objectives && pointsOf(battle);
  if (conceded !== undefined) return { destroyed, ...(points && { points }), conceded, winner: enemyOf(conceded) };
  if (points) return { destroyed, points, ...(points[0] !== points[1] && { winner: points[0] > points[1] ? 0 : 1 }) };
  const difference = destroyed[0] - destroyed[1];
  const isDraw = Math.abs(difference) < rules.values.drawShare * Math.max(battle.forces[0].cost, battle.forces[1].cost);
  return isDraw || difference === 0 ? { destroyed } : { destroyed, winner: difference > 0 ? 0 : 1 };
}

function finish(battle: Battle, rules: BattleRules, conceded?: Side) {
  battle.phase = 'finished';
  battle.reaction = undefined;
  battle.result = resultOf(battle, rules, conceded);
  battle.log.push({ type: 'end' });
}

const hasUnits = (battle: Battle, side: Side) => battle.units.some((unit) => unit.side === side && unit.status === 'ready');

/** Points of a side for some of the objectives, by who controls each one. */
function score(battle: Battle, rules: BattleRules, reason: 'command' | 'hold' | 'contest', doesCount: (control: Side | null, index: number) => boolean) {
  const objectives = (battle.objectives ?? []).filter((objective, index) => doesCount(controlOf(battle, rules, objective), index)).map(({ id }) => id);
  if (objectives.length > 0) battle.log.push({ type: 'score', side: battle.active, points: objectives.length * rules.values.objectives[reason], reason, objectives });
}

/** Without objectives, a side without units ends the battle. With them, the other one goes on scoring. */
const isDecided = (battle: Battle) => (battle.objectives ? !hasUnits(battle, 0) && !hasUnits(battle, 1) : !hasUnits(battle, 0) || !hasUnits(battle, 1));

/** Its friends nearby will have to check their morale. */
function remove(battle: Battle, unit: BattleUnit, status: 'destroyed' | 'fled', rules: BattleRules) {
  unit.status = status;
  unit.watching = false;
  if (status === 'destroyed') battle.log.push({ type: 'lost', unit: unit.id });
  if (battle.objectives) battle.log.push({ type: 'score', side: enemyOf(unit.side), points: lossPoints(unit, rules), reason: 'destroyed', unit: unit.id });
  for (const friend of battle.units) {
    if (friend.side === unit.side && isPlaced(friend) && unit.at && distanceBetween(friend.at, unit.at) <= rules.values.moraleDistance) {
      friend.alarmed = true;
    }
  }
}

const isWorn = (unit: BattleUnit, rules: BattleRules) => {
  if (unit.hitPoints * 2 <= fullHitPoints(unit, rules)) return true;
  const profile = profileOf(unit, rules);
  return isGun(unit, rules) && 'casualtiesThreshold' in profile && unit.casualties * 2 >= (profile.casualtiesThreshold ?? Infinity);
};

/** Every unit that has to check its morale does it at once. */
function checkMorale(battle: Battle, units: BattleUnit[], rules: BattleRules, dice: Dice) {
  const checking = units.filter((unit) => (unit.bloodied && isWorn(unit, rules)) || unit.disorder >= MAX_DISORDER || unit.alarmed);
  const rolls = dice.ask({ kind: 'morale', dice: checking.map((unit) => ({ unit: unit.id, need: profileOf(unit, rules).morale })) });
  // What happens during these checks counts for the next ones.
  for (const unit of units) Object.assign(unit, { alarmed: false, bloodied: false, shaken: unit.shaken && checking.includes(unit) });
  checking.forEach((unit, index) => {
    const need = profileOf(unit, rules).morale;
    const roll = rolls[index]!;
    const result = roll >= need ? 'steady' : unit.shaken ? 'fled' : 'shaken';
    unit.shaken = result === 'shaken';
    battle.log.push({ type: 'morale', unit: unit.id, roll, need, result });
    if (result === 'fled') remove(battle, unit, 'fled', rules);
  });
}

/** Rolls the recovery dice of some units at once. `command` is the unit that has each one in command, if it helps. */
function recover(battle: Battle, groups: Array<{ unit: BattleUnit; count: number; command?: BattleUnit }>, rules: BattleRules, dice: Dice) {
  const dieOf = ({ unit, command }: (typeof groups)[number]) => {
    const { recover: goal } = profileOf(unit, rules);
    const value = rules.values.commandRecovery;
    // A 1 always fails.
    return command ? { unit: unit.id, goal, need: Math.max(2, goal - value), parts: [{ key: 'command' as const, value }], failsOnOne: true } : { unit: unit.id, need: goal };
  };
  const all = dice.ask({ kind: 'recover', dice: groups.flatMap((group) => Array.from({ length: group.count }, () => dieOf(group))) });
  for (const group of groups) {
    const { unit, count, command } = group;
    const { need } = dieOf(group);
    const rolls = all.splice(0, count);
    const passed = rolls.filter((roll) => roll >= need).length;
    const recovered = Math.min(passed, Math.max(0, unit.disorder - leastDisorder(unit, rules)));
    unit.disorder -= recovered;
    unit.failedRecovery = rolls.length - passed;
    battle.log.push({ type: 'recover', unit: unit.id, rolls, need, recovered, ...(command && { command: command.id }) });
  }
}

/** Command phase of a side: points of its objectives, morale, and organisation. */
function startTurn(battle: Battle, side: Side, rules: BattleRules, dice: Dice) {
  battle.active = side;
  battle.phase = 'command';
  battle.playerTurn += 1;
  battle.log.push({ type: 'turn', side, turn: roundOf(battle) });
  battle.held = battle.objectives?.map((objective) => controlOf(battle, rules, objective));
  score(battle, rules, 'command', (control) => control === side);
  const own = battle.units.filter((unit) => unit.side === side && isPlaced(unit));
  for (const unit of own) {
    unit.previousPace = unit.pace;
    unit.pace = undefined;
    unit.action = undefined;
    unit.watching = false;
    unit.fired = [];
    unit.fire = undefined;
    unit.turret = undefined;
    unit.failedRecovery = 0;
  }
  checkMorale(battle, own, rules, dice);
  const recovering = own.filter((unit) => unit.status === 'ready' && unit.disorder > leastDisorder(unit, rules));
  recover(battle, recovering.map((unit) => ({ unit, count: Math.ceil(unit.disorder / rules.values.recoveryPoints), command: commandOf(battle, unit, rules) })), rules, dice);
  if (isDecided(battle)) finish(battle, rules);
  else if (!hasUnits(battle, side)) endTurn(battle, rules, dice);
}

/** Points of the end of a turn, and start of the next one. The turns of a side without units are passed over. */
function endTurn(battle: Battle, rules: BattleRules, dice: Dice) {
  const { active, held } = battle;
  score(battle, rules, 'hold', (control) => control === active);
  score(battle, rules, 'contest', (control, index) => held?.[index] === enemyOf(active) && control !== enemyOf(active));
  const last = 2 * turnsOf(battle, rules);
  let side = enemyOf(active);
  if (battle.playerTurn < last && !hasUnits(battle, side)) {
    battle.playerTurn += 1;
    side = active;
  }
  if (battle.playerTurn >= last || isDecided(battle)) finish(battle, rules);
  else startTurn(battle, side, rules, dice);
}

/** Each side rolls a die, and again if they tie. */
function rollInitiative(battle: Battle, dice: Dice) {
  const rolls: Array<[number, number]> = [];
  let last: [number, number];
  do {
    last = dice.ask({ kind: 'initiative', dice: [{ side: 0 }, { side: 1 }] }) as [number, number];
    rolls.push(last);
  } while (last[0] === last[1]);
  battle.first = last[0] > last[1] ? 0 : 1;
  battle.active = battle.first;
  battle.phase = 'zone';
  battle.log.push({ type: 'initiative', side: battle.first, rolls });
}

/** The first zone of the map is always that of side A, so they are exchanged if needed. */
function chooseZone(battle: Battle, zone: Side) {
  const [first, second] = battle.map.zones;
  if (zone !== battle.active) battle.map = { ...battle.map, zones: [second, first] };
  battle.units = facingEnemy(battle);
  battle.phase = 'deployment';
  battle.log.push({ type: 'zone', side: battle.active });
}

/** Passes to the other side, unless only one has units left. The battle starts when nobody has. */
function endDeployment(battle: Battle, rules: BattleRules, dice: Dice) {
  battle.deploying = undefined;
  const hasWaiting = (side: Side) => battle.units.some((unit) => unit.side === side && isWaiting(unit));
  if (hasWaiting(enemyOf(battle.active))) battle.active = enemyOf(battle.active);
  else if (!hasWaiting(battle.active)) startTurn(battle, battle.first, rules, dice);
}

/** Changes the unit placed in this go, if there was another. */
function place(battle: Battle, unit: BattleUnit, at: Point, angle: number) {
  const other = battle.units.find(({ id }) => id === battle.deploying && id !== unit.id);
  if (other) other.at = undefined;
  battle.deploying = unit.id;
  Object.assign(unit, { at, angle });
}

function autoPlace(battle: Battle, rules: BattleRules, unit: BattleUnit, dice: Dice) {
  const others = battle.units.filter(({ id }) => id !== battle.deploying);
  const spot = freeSpot({ ...battle, units: others }, rules, unit);
  if (spot) {
    place(battle, unit, spot, unit.angle);
    return;
  }
  unit.status = 'absent';
  endDeployment(battle, rules, dice);
}

/** Stops before the last confirmation, so that the battle does not start by surprise. */
function placeAll(battle: Battle, rules: BattleRules, dice: Dice) {
  while (battle.phase === 'deployment' && battle.units.some(isWaiting)) {
    if (battle.deploying) endDeployment(battle, rules, dice);
    const unit = nextToPlace(battle, rules);
    if (unit) autoPlace(battle, rules, unit, dice);
  }
}

function next(battle: Battle, rules: BattleRules, dice: Dice): Refusal | undefined {
  switch (battle.phase) {
    case 'initiative':
      rollInitiative(battle, dice);
      return undefined;
    case 'deployment': {
      if (!battle.deploying && battle.units.some((unit) => unit.side === battle.active && isWaiting(unit))) return refuse('unplaced');
      endDeployment(battle, rules, dice);
      return undefined;
    }
    case 'command':
      battle.phase = 'movement';
      return undefined;
    case 'movement':
      battle.phase = 'actions';
      return undefined;
    case 'actions':
      battle.phase = 'combat';
      return undefined;
    case 'combat':
      endTurn(battle, rules, dice);
      return undefined;
    default:
      return refuse('phase');
  }
}

/** Where each unit on watch would shoot best at an enemy, among the places where it has been. */
function watchersOf(battle: Battle, rules: BattleRules, target: Placed, places: Point[]) {
  return battle.units.flatMap((unit) => {
    if (unit.side === target.side || !isPlaced(unit) || !unit.watching || firingProblem(battle, unit, true)) return [];
    let best: { at: Point; chance: number } | undefined;
    for (const at of places) {
      weaponsOf(unit, rules).forEach(({ id }, weapon) => {
        for (const { id: profile } of rules.weapons.get(id)?.profiles ?? []) {
          const shot = planShot(battle, rules, unit, { weapon, profile, target, at, isWatch: true });
          if (!isRefusal(shot) && shot.chance > (best?.chance ?? 0)) best = { at, chance: chanceOf(shot.need) };
        }
      });
    }
    return best ? [{ unit: unit.id, at: best.at }] : [];
  });
}

function alert(battle: Battle, rules: BattleRules, target: BattleUnit, places: Point[]) {
  if (!isPlaced(target)) return;
  const watchers = watchersOf(battle, rules, target, places);
  battle.reaction = watchers.length > 0 ? { target: target.id, watchers } : undefined;
}

/** One place for every inch of a walk, with its end. */
const sampled = (steps: Point[]) => steps.filter((_, index) => index > 0 && (index % 4 === 0 || index === steps.length - 1));

function shoot(battle: Battle, rules: BattleRules, unit: Placed, aim: Aim, dice: Dice): Refusal | undefined {
  const shot = planShot(battle, rules, unit, aim);
  if (isRefusal(shot)) return shot;
  battle.log.push(...resolveShot(battle, rules, unit, aim, shot, dice));
  if (isOut(aim.target, rules)) {
    if (aim.at) aim.target.at = aim.at;
    remove(battle, aim.target, 'destroyed', rules);
    if (isDecided(battle)) finish(battle, rules);
  }
  return undefined;
}

function act(battle: Battle, rules: BattleRules, unit: Placed, order: Extract<Order, { type: 'act' }>, dice: Dice): Refusal | undefined {
  if (unit.action) return refuse('acted');
  switch (order.action) {
    case 'aim':
      unit.aimTurn = battle.playerTurn + 2;
      break;
    case 'watch':
      if (unit.pace) return refuse('mustStay');
      if (unit.shaken) return refuse('shaken');
      if (unit.disorder >= MAX_DISORDER) return refuse('disordered');
      unit.watching = true;
      break;
    case 'digIn':
      if (!isInfantry(unit, rules)) return refuse('infantryOnly');
      if (unit.pace) return refuse('mustStay');
      unit.dugIn = true;
      break;
    case 'reorganise':
      if (unit.failedRecovery === 0 || unit.disorder <= leastDisorder(unit, rules)) return refuse('nothingToRecover');
      break;
  }
  unit.action = order.action;
  battle.log.push({ type: 'action', unit: unit.id, action: order.action });
  if (order.action === 'reorganise') recover(battle, [{ unit, count: unit.failedRecovery }], rules, dice);
  return undefined;
}

function follow(battle: Battle, order: Order, rules: BattleRules, dice: Dice): Refusal | undefined {
  if (battle.phase === 'finished') return refuse('phase');
  if (order.type === 'concede') return void finish(battle, rules, order.side ?? (battle.reaction ? enemyOf(battle.active) : battle.active));

  const { reaction } = battle;
  if (reaction) {
    if (order.type === 'pass') return void (battle.reaction = undefined);
    if (order.type !== 'react') return refuse('reaction');
    const watcher = reaction.watchers.find(({ unit }) => unit === order.unit);
    const [unit, target] = [unitIn(battle, order.unit), unitIn(battle, reaction.target)];
    if (!watcher || !unit || !target || !isPlaced(unit) || !isPlaced(target)) return refuse('unit');
    const problem = shoot(battle, rules, unit, { weapon: order.weapon, profile: order.profile, target, at: watcher.at, isWatch: true, extras: order.extras, cover: order.cover }, dice);
    if (problem) return problem;
    unit.watching = false;
    const watchers = reaction.watchers.filter((other) => other !== watcher);
    const goesOn = !battle.result && isPlaced(target) && watchers.length > 0;
    battle.reaction = goesOn ? { ...reaction, watchers } : undefined;
    return undefined;
  }

  if (order.type === 'next') return next(battle, rules, dice);
  if (order.type === 'react' || order.type === 'pass') return refuse('reaction');
  if (order.type === 'placeAll') {
    if (battle.phase !== 'deployment') return refuse('phase');
    placeAll(battle, rules, dice);
    return undefined;
  }
  if (order.type === 'chooseZone') return battle.phase === 'zone' ? void chooseZone(battle, order.zone) : refuse('phase');
  if (order.type === 'autoPlace') {
    if (battle.phase !== 'deployment') return refuse('phase');
    const chosen = order.unit === undefined ? nextToPlace(battle, rules) : unitIn(battle, order.unit);
    if (!chosen) return refuse('unit');
    if (chosen.side !== battle.active) return refuse('side');
    if (!isWaiting(chosen)) return refuse('deployed');
    return void autoPlace(battle, rules, chosen, dice);
  }

  const unit = unitIn(battle, order.unit);
  if (!unit || unit.status !== 'ready') return refuse('unit');
  if (unit.side !== battle.active) return refuse('side');
  if (order.type === 'place') {
    if (battle.phase !== 'deployment') return refuse('phase');
    if (unit.at && unit.id !== battle.deploying) return refuse('deployed');
    // The unit that it replaces leaves its place free.
    const others = { ...battle, units: battle.units.filter(({ id }) => id !== battle.deploying || id === unit.id) };
    const problem = placeProblem(others, rules, unit, order.at, order.angle);
    if (problem) return refuse(problem);
    place(battle, unit, order.at, order.angle);
    return undefined;
  }
  if (!isPlaced(unit)) return refuse('unit');

  switch (order.type) {
    case 'move': {
      if (battle.phase !== 'movement') return refuse('phase');
      if (unit.pace) return refuse('moved');
      const plan = planMove(battle, rules, unit, order.pace, order.path, order.angle);
      if (isRefusal(plan)) return plan;
      const last = plan.steps[plan.steps.length - 2]!;
      const heading = (Math.atan2(plan.end.y - last.y, plan.end.x - last.x) * 180) / Math.PI;
      Object.assign(unit, { at: plan.end, pace: order.pace, dugIn: false, angle: (Math.round(order.angle ?? heading) + 360) % 360 });
      if (order.pace === 'dash' && isInfantry(unit, rules)) {
        unit.disorder = Math.min(MAX_DISORDER, unit.disorder + rules.values.dashDisorder);
      }
      battle.log.push({ type: 'move', unit: unit.id, pace: order.pace, distance: plan.distance });
      alert(battle, rules, unit, sampled(plan.steps));
      return undefined;
    }
    case 'turn':
      if (battle.phase !== 'movement') return refuse('phase');
      unit.angle = ((Math.round(order.angle) % 360) + 360) % 360;
      return undefined;
    case 'act':
      return battle.phase === 'actions' ? act(battle, rules, unit, order, dice) : refuse('phase');
    case 'shoot': {
      const target = unitIn(battle, order.target);
      if (!target || !isPlaced(target) || target.side === unit.side) return refuse('unit');
      const problem = shoot(battle, rules, unit, { weapon: order.weapon, profile: order.profile, target, extras: order.extras, cover: order.cover, isFull: order.isFull }, dice);
      if (problem) return problem;
      if (!battle.result) alert(battle, rules, unit, [unit.at]);
      return undefined;
    }
  }
}

/** Follows an order with the dice that the players have rolled for it, or gives the next group that it needs. */
export function followsWith(battle: Battle, order: Order, rules: BattleRules, rolled: ReadonlyArray<readonly number[]>): Battle | Refusal | RollNeeded {
  const draft = draftOf(battle);
  const dice = diceRolled(draft.dice, rolled);
  try {
    return follow(draft, order, rules, dice) ?? { ...draft, dice: dice.state };
  } catch (error) {
    if (error instanceof RollNeeded) return error;
    throw error;
  }
}

/** Follows an order, with random dice. The battle given never changes. */
export function follows(battle: Battle, order: Order, rules: BattleRules): Battle | Refusal {
  const draft = draftOf(battle);
  const dice = diceFrom(draft.dice);
  const refusal = follow(draft, order, rules, dice);
  return refusal ?? { ...draft, dice: dice.state };
}
