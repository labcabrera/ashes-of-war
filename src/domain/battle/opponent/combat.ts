/**
 * Shots, what is done instead of shooting, and the answers of the units on watch.
 */
import type { Point } from '../../map/types.ts';
import { bearing, commandOf, distanceBetween, isPlaced, profileOf, type Placed } from '../field.ts';
import { leastDisorder } from '../fire.ts';
import { turnsOf } from '../objectives.ts';
import { MAX_DISORDER, type Action, type BattleView, type Order } from '../types.ts';
import { withLuck } from './choose.ts';
import { seenFrom, threatsTo } from './places.ts';
import type { Mind } from './types.ts';
import { asCombat, choicesOf, enemiesOf, nearestTo, rested, volleyOf } from './worth.ts';

/** Shots that take less than this are not worth it. */
const LEAST = 0.02;
/** Inches that an enemy may have advanced when it is seen. */
const ADVANCES = [0, 4, 8] as const;

const ownUnits = (view: BattleView) => view.units.filter(isPlaced).filter(({ side }) => side === view.active);

/** What each enemy could take from the side in its next turn from where it is, if there is one. */
function dangersOf({ view, rules, weights, ...mind }: Mind, enemies: readonly Placed[]): ReadonlyMap<string, number> | undefined {
  if (!weights.plan?.danger || view.playerTurn >= 2 * turnsOf(view, rules)) return undefined;
  const units = ownUnits(view);
  return new Map(enemies.map((enemy) => [enemy.id, weights.plan!.danger * Math.max(0, ...units.map((unit) => {
    const turned = { ...rested(enemy), angle: bearing(enemy.at, unit.at) };
    return volleyOf({ ...mind, view, rules, weights }, asCombat(view, turned), turned, [unit]);
  }))]));
}

/** The best shot of the whole side. After it, everything is thought again. */
export function combatOrder(known: Mind): Order {
  const { view } = known;
  const mind = { ...known, dangers: dangersOf(known, enemiesOf(view, view.active)) };
  const targets = enemiesOf(view, view.active);
  const options = ownUnits(view)
    .flatMap((unit) => choicesOf(mind, view, unit, targets).map((choice) => ({ ...choice, unit, gain: choice.worth })))
    .filter(({ gain }) => gain > LEAST)
    .sort((a, b) => b.gain - a.gain);
  const [best] = withLuck(mind, options, `shot-${view.log.length}`);
  return best ? { type: 'shoot', unit: best.unit.id, weapon: best.weapon, profile: best.profile, target: best.target.id, ...(best.isFull && { isFull: true }) } : { type: 'next' };
}

/** What a unit on watch expects from an enemy that comes closer. */
function watchedWorth(mind: Mind, unit: Placed, enemies: readonly Placed[]): number {
  const watching = { ...rested(unit), watching: true };
  const view = asCombat(mind.view, watching);
  return Math.max(0, ...enemies.map((enemy) => {
    const length = Math.max(1, distanceBetween(enemy.at, unit.at));
    const shots = ADVANCES.map((advance): number => {
      const share = Math.min(0.8, advance / length);
      const at: Point = { x: enemy.at.x + (unit.at.x - enemy.at.x) * share, y: enemy.at.y + (unit.at.y - enemy.at.y) * share };
      // Only one weapon answers.
      return Math.max(0, ...choicesOf(mind, view, watching, [enemy], { at, isWatch: true }).map(({ worth }) => worth));
    });
    return shots.reduce((total, worth) => total + worth, 0) / shots.length;
  }));
}

/** What each action is worth for a unit, when it is allowed. */
function actionsOf(mind: Mind, unit: Placed): Array<{ action: Action; gain: number }> {
  const { view, rules, weights } = mind;
  const profile = profileOf(unit, rules);
  const enemies = enemiesOf(view, unit.side);
  const canFight = !unit.shaken && unit.disorder < MAX_DISORDER;
  const options: Array<{ action: Action; gain: number }> = [];

  const lost = unit.disorder - leastDisorder(unit, rules);
  if (unit.failedRecovery > 0 && lost > 0) {
    const need = Math.max(2, profile.recover - (commandOf(view, unit, rules) ? rules.values.commandRecovery : 0));
    const recovered = Math.min(lost, (unit.failedRecovery * (7 - need)) / 6);
    options.push({ action: 'reorganise', gain: (weights.organisation * profile.cost * recovered) / MAX_DISORDER });
  }
  if (canFight && !unit.pace) options.push({ action: 'watch', gain: weights.watch * watchedWorth(mind, unit, enemies) });
  if (canFight && !unit.pace) {
    const seen = seenFrom(mind, view, unit.at, enemies);
    const still = rested(unit);
    const aimed = { ...still, aimTurn: view.playerTurn };
    const volley = (state: Placed) => volleyOf(mind, asCombat(view, state), state, seen.filter(({ pace }) => !pace));
    options.push({ action: 'aim', gain: weights.aim * (volley(aimed) - volley(still)) });
  }
  if (profile.type === 'infantry' && !unit.pace && !unit.dugIn) {
    const seen = seenFrom(mind, view, unit.at, enemies);
    const threat = (state: Placed) => threatsTo(mind, asCombat(view, state), state, seen).reduce((total, { worth }) => total + worth, 0);
    options.push({ action: 'digIn', gain: weights.threat * (threat(unit) - threat({ ...unit, dugIn: true })) });
  }
  return options;
}

/** Acting means not shooting, so it has to be worth more than the shots that are lost. */
export function actionOrder(mind: Mind): Order {
  const { view } = mind;
  for (const unit of ownUnits(view)) {
    if (unit.action) continue;
    const [best] = actionsOf(mind, unit).sort((a, b) => b.gain - a.gain);
    if (!best || best.gain <= LEAST) continue;
    if (best.gain > volleyOf(mind, asCombat(view), unit, enemiesOf(view, unit.side))) return { type: 'act', unit: unit.id, action: best.action };
  }
  return { type: 'next' };
}

/** Shoots at what it sees, or waits for something better that has not moved yet. */
export function reactionOrder(mind: Mind): Order {
  const { view, weights } = mind;
  const { target: id, watchers } = view.reaction!;
  const target = view.units.filter(isPlaced).find((unit) => unit.id === id);
  if (!target) return { type: 'pass' };
  const options = watchers.flatMap(({ unit: watcherId, at }) => {
    const unit = view.units.filter(isPlaced).find((other) => other.id === watcherId);
    if (!unit) return [];
    const [best] = choicesOf(mind, view, unit, [target], { at, isWatch: true }).sort((a, b) => b.worth - a.worth);
    if (!best) return [];
    const others = enemiesOf(view, unit.side).filter((enemy) => enemy.id !== id && !enemy.pace);
    const later = view.phase === 'movement' && nearestTo(unit.at, others) ? weights.watch * watchedWorth(mind, unit, others) : 0;
    return best.worth > later ? [{ unit, best }] : [];
  }).sort((a, b) => b.best.worth - a.best.worth);
  const [first] = options;
  return first ? { type: 'react', unit: first.unit.id, weapon: first.best.weapon, profile: first.best.profile } : { type: 'pass' };
}
