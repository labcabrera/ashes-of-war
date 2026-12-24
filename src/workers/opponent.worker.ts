/**
 * Thinks for the computer out of the page, which goes on answering meanwhile. It receives the rules once, and then a battle for each
 * question.
 */
import { createMind, decide } from '../domain/battle/opponent/decide';
import type { Level, Mind, Weights } from '../domain/battle/opponent/types';
import type { BattleRules, BattleView, Order } from '../domain/battle/types';

export type Question =
  | { type: 'start'; rules: BattleRules; levels: Record<Level, Weights> }
  | { type: 'ask'; id: number; view: BattleView; level: Level };
export type Answer = { type: 'ready' } | { type: 'order'; id: number; order?: Order; error?: string };

let start: Extract<Question, { type: 'start' }> | undefined;
const minds = new Map<Level, Omit<Mind, 'view'>>();
const answer = (message: Answer) => self.postMessage(message);

self.onmessage = ({ data }: MessageEvent<Question>) => {
  if (data.type === 'start') {
    start = data;
    answer({ type: 'ready' });
    return;
  }
  const { id, view, level } = data;
  try {
    const mind = minds.get(level) ?? createMind(start!.rules, start!.levels[level]);
    minds.set(level, mind);
    answer({ type: 'order', id, order: decide(view, mind) });
  } catch (error) {
    answer({ type: 'order', id, error: String(error) });
  }
};
