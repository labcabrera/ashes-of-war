/**
 * What a unit would see from a place: where an enemy would be in the open, and where it would have cover. It asks the same questions as a shot.
 */
import type { Point } from '../map/types.ts';
import { effectsOf } from '../map/geometry.ts';
import { coverAt, coverOf, elementsOf, isPlaced, sightBlocker } from './field.ts';
import type { BattleRules, BattleUnit, BattleView } from './types.ts';

/** Inches between the points of the grid. */
export const SIGHT_STEP = 0.5;

export type Sight = 'hidden' | 'open' | 'cover';

export interface SightArea {
  columns: number;
  rows: number;
  /** By rows, from the top left corner. */
  points: Sight[];
}

/** The enemies that a unit sees from a place, and whether they have cover against it, also by being dug in. */
export function enemiesSeen(battle: BattleView, rules: BattleRules, { side }: BattleUnit, from: Point): Map<string, Exclude<Sight, 'hidden'>> {
  const elements = elementsOf(battle, rules);
  return new Map(battle.units.filter(isPlaced)
    .filter((enemy) => enemy.side !== side && !sightBlocker(battle, rules, from, enemy.at, elements))
    .map((enemy) => [enemy.id, coverOf(battle, rules, enemy, from) === 'none' ? 'open' : 'cover']));
}

export function sightFrom(battle: BattleView, rules: BattleRules, from: Point): SightArea {
  const elements = elementsOf(battle, rules);
  const blockers = elements.filter((element) => effectsOf(element, rules.terrain).blocksSight);
  const covers = elements.filter((element) => effectsOf(element, rules.terrain).cover !== 'none');
  const [columns, rows] = [Math.floor(battle.map.width / SIGHT_STEP) + 1, Math.floor(battle.map.height / SIGHT_STEP) + 1];
  const points = Array.from({ length: columns * rows }, (_, index): Sight => {
    const at = { x: (index % columns) * SIGHT_STEP, y: Math.floor(index / columns) * SIGHT_STEP };
    if (sightBlocker(battle, rules, from, at, blockers)) return 'hidden';
    return coverAt(rules, covers, at, from) === 'none' ? 'open' : 'cover';
  });
  return { columns, rows, points };
}
