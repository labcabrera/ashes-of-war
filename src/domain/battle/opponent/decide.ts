/**
 * The computer as a player: from what it sees of a battle, its next order. It has the same information and rules as a person, and it
 * is asked again after each order.
 */
import { isWaiting } from '../force.ts';
import { enemyOf } from '../orders.ts';
import type { Battle, BattleRules, BattleView, Order, Side } from '../types.ts';
import { actionOrder, combatOrder, reactionOrder } from './combat.ts';
import { deploymentOrder, zoneOrder } from './deployment.ts';
import { movementOrder } from './movement.ts';
import type { Mind, Weights } from './types.ts';

/** Without its dice, so that the rolls to come cannot be known. */
export function viewOf(battle: Battle): BattleView {
  const view: BattleView & { dice?: number } = { ...battle };
  delete view.dice;
  return view;
}

/** The side that has to give the next order. */
export const decidingSide = ({ active, reaction }: Pick<BattleView, 'active' | 'reaction'>): Side => (reaction ? enemyOf(active) : active);

/** An order that is always allowed, for when there is no better one. */
export function simplestOrder(view: BattleView): Order {
  if (view.reaction) return { type: 'pass' };
  if (view.phase === 'zone') return { type: 'chooseZone', zone: 0 };
  if (view.phase === 'deployment' && !view.deploying && view.units.some((unit) => unit.side === view.active && isWaiting(unit))) return { type: 'autoPlace' };
  return { type: 'next' };
}

/** A mind can be kept between orders to think faster. It never changes what it decides. */
export const createMind = (rules: BattleRules, weights: Weights): Omit<Mind, 'view'> => ({ rules, weights, memory: new Map(), places: new Map(), atlases: new Map() });

/** More than this is not worth remembering. */
const MOST_AVERAGES = 50_000;
const MOST_PLACES = 100;
const MOST_BATTLES = 4;

export function decide(view: BattleView, known: Omit<Mind, 'view'>): Order {
  if (known.memory.size > MOST_AVERAGES) known.memory.clear();
  if (known.atlases.size > MOST_BATTLES) known.atlases.clear();
  if (known.places.size > MOST_PLACES) known.places.clear();
  const mind: Mind = { ...known, view };
  if (view.reaction) return reactionOrder(mind);
  switch (view.phase) {
    case 'zone': return zoneOrder(mind);
    case 'deployment': return deploymentOrder(mind);
    case 'movement': return movementOrder(mind);
    case 'actions': return actionOrder(mind);
    case 'combat': return combatOrder(mind);
    default: return simplestOrder(view);
  }
}
