/**
 * What the computer is playing for: it takes risks when it is losing and keeps what it has when it is winning.
 */
import { resultOf } from '../orders.ts';
import { turnsOf } from '../objectives.ts';
import type { Side } from '../types.ts';
import type { Mind } from './types.ts';

/** What the threat counts for a side now. The nearer the end, the more the result matters. */
export function riskOf({ view, rules, weights }: Mind, side: Side): number {
  const { destroyed, points } = resultOf(view, rules);
  const rival = side === 0 ? 1 : 0;
  const cost = Math.max(1, view.forces[0].cost, view.forces[1].cost);
  const lead = (destroyed[side] - destroyed[rival]) / cost;
  const elapsed = Math.min(1, view.playerTurn / (2 * turnsOf(view, rules)));
  // Twice the margin of a draw is as good, or as bad, as it needs to be.
  const { command, hold } = rules.values.objectives;
  // With objectives, holding one more for two turns is.
  const share = points ? (points[side] - points[rival]) / (2 * (command + hold)) : lead / (2 * rules.values.drawShare);
  const standing = Math.max(-1, Math.min(1, share));
  return weights.threat * (1 + weights.posture * standing * elapsed);
}
