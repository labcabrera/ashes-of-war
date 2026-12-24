/**
 * Choices with some luck, that do not touch the dice of the battle: the same battle always gives the same one.
 */
import type { Mind } from './types.ts';

/** FNV-1a, a hash that is short and spreads well. */
export function hashOf(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193) >>> 0;
  return hash;
}

/** Puts first one of the options that are nearly as good as the best one. They have to be sorted, and be better than nothing. */
export function withLuck<Option extends { gain: number }>({ view, weights }: Mind, options: Option[], what: string): Option[] {
  const [best] = options;
  if (!best || weights.precision >= 1) return options;
  const good = options.filter(({ gain }) => gain >= best.gain * weights.precision);
  const chosen = good[hashOf(`${view.id}/${view.playerTurn}/${what}`) % good.length]!;
  return [chosen, ...options.filter((option) => option !== chosen)];
}
