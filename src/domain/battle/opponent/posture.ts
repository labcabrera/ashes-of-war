/**
 * What the computer is playing for: it takes risks when it is losing and keeps what it has when it is winning.
 */
import { resultOf } from '../orders.ts';
import type { Side } from '../types.ts';
import type { Mind } from './types.ts';

/** What the threat counts for a side now. The nearer the end, the more the result matters. */
export function riskOf({ view, rules, weights }: Mind, side: Side): number {
  const { destroyed } = resultOf(view, rules);
  const cost = Math.max(1, view.forces[0].cost, view.forces[1].cost);
  const lead = (destroyed[side] - destroyed[side === 0 ? 1 : 0]) / cost;
  const elapsed = Math.min(1, view.playerTurn / (2 * rules.values.turns));
  // Twice the margin of a draw is as good, or as bad, as it needs to be.
  const standing = Math.max(-1, Math.min(1, lead / (2 * rules.values.drawShare)));
  return weights.threat * (1 + weights.posture * standing * elapsed);
}
