/**
 * Who plays each side, a person or the computer, and whose each die is.
 */
import type { DieRequest, RollKind } from './dice.ts';
import { enemyOf } from './orders.ts';
import type { Battle, Computer, Order, Side } from './types.ts';

type Played = Pick<Battle, 'forces'>;

/** The computer that plays a side now, if a person has not taken it over. */
export function computerOf({ forces }: Played, side: Side): Computer | undefined {
  const { computer } = forces[side];
  return computer && !computer.isAway ? computer : undefined;
}

/** The side that belongs to the computer, even while a person has taken it over. */
export const computerSideOf = ({ forces }: Played): Side | undefined => (forces[0].computer ? 0 : forces[1].computer ? 1 : undefined);

/** A person takes over the side of the computer, or gives it back. */
export function handOver(battle: Battle): Battle {
  const change = (side: Side) => {
    const { computer, ...force } = battle.forces[side];
    return computer ? { ...force, computer: computer.isAway ? { level: computer.level } : { level: computer.level, isAway: true } } : force;
  };
  return { ...battle, forces: [change(0), change(1)] };
}

/** What the side of the target rolls in an attack. The rest is of who shoots, even if it is about the target. */
const OF_TARGET: readonly RollKind[] = ['suppression', 'save', 'resilience'];

/** The side that rolls a die that an order needs. */
export function rollerOf({ units, active }: Pick<Battle, 'units' | 'active'>, order: Order, kind: RollKind, die: DieRequest): Side {
  const sideOf = (id?: string) => units.find((unit) => unit.id === id)?.side ?? active;
  if (die.side !== undefined) return die.side;
  if (order.type !== 'shoot' && order.type !== 'react') return sideOf(die.unit);
  const shooter = sideOf(order.unit);
  return OF_TARGET.includes(kind) ? enemyOf(shooter) : shooter;
}
