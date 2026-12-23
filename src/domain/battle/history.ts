/**
 * Taking back the last unit that has moved. The history has the battle before each order, the oldest first, without
 * anything that was rolled.
 */
import type { Battle } from './types.ts';

export interface LastMove {
  /** The unit that has moved. */
  unit: string;
  /** The battle as if it had not. */
  before: Battle;
  /** What can still be undone after taking it back. */
  history: Battle[];
}

/** The last movement of this phase, if it can be undone. */
export function lastMove(history: readonly Battle[], battle: Battle): LastMove | undefined {
  if (battle.phase !== 'movement' || battle.reaction) return undefined;
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const [before, after] = [history[index]!, history[index + 1] ?? battle];
    const moved = after.units.find(({ id, pace }) => pace && !before.units.find((unit) => unit.id === id)?.pace);
    if (!moved) continue;
    // Since then the other units have only been turned, and they stay as they are.
    const angles = new Map(battle.units.map(({ id, angle }) => [id, angle]));
    const units = before.units.map((unit) => (unit.id === moved.id ? unit : { ...unit, angle: angles.get(unit.id) ?? unit.angle }));
    return { unit: moved.id, before: { ...before, units }, history: history.slice(0, index) };
  }
  return undefined;
}
