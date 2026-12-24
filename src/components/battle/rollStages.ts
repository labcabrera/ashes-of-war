/**
 * The phases in which an attack is resolved, and the rolls of each one. They are only a way of showing them: the order of the
 * rolls is that of the domain.
 */
import type { RollKind } from '../../domain/battle/dice';
import type { GameIconId } from '../symbols/GameIcon';

export type Stage = 'hit' | 'armour' | 'hitPoints' | 'organisation' | 'casualties' | 'result';
export type StageState = 'done' | 'current' | 'pending' | 'skipped';

const STAGE_OF: Partial<Record<RollKind, Stage>> = {
  shot: 'hit', again: 'hit', reliability: 'hit',
  penetration: 'armour', resilience: 'armour',
  damage: 'hitPoints', lost: 'hitPoints',
  suppression: 'organisation', save: 'casualties',
};

export const STAGE_ICONS: Record<Stage, GameIconId> = {
  hit: 'aim', armour: 'armour', hitPoints: 'hitPoints', organisation: 'disorder', casualties: 'cover', result: 'armyBuilder',
};

/** Other rolls, such as those of morale, are not part of an attack. */
export const stageOf = (kind: RollKind): Stage | undefined => STAGE_OF[kind];

/**
 * Every phase of an attack, from the rolls that can come after the shots.
 * @param rolled what has been rolled
 * @param current what is being rolled. Without it, the attack has ended.
 */
export function stagesOf(effects: readonly RollKind[], rolled: readonly RollKind[], current?: RollKind): Array<{ stage: Stage; state: StageState }> {
  const found = effects.flatMap((kind) => stageOf(kind) ?? []);
  const stages = [...new Set<Stage>(['hit', ...found, 'result'])];
  const now = stages.indexOf((current && stageOf(current)) ?? 'result');
  const done = new Set(rolled.map(stageOf));
  return stages.map((stage, index) => ({
    stage,
    state: index === now ? 'current' : index > now ? 'pending' : done.has(stage) ? 'done' : 'skipped',
  }));
}
