/**
 * Text form of game values, as written in the rules.
 */
import type { Penetration } from '../domain/types';

export const formatInches = (value: number) => `${value}"`;

export const formatModifier = (value: number) => (value > 0 ? `+${value}` : String(value));

/** "12 24/20/-1" when calculated; an asterisk marks values without historical basis. */
export function formatPenetration(penetration: Penetration | undefined): string {
  if (!penetration) return '-';
  if (!penetration.calculated) return `${penetration.base}*`;
  const { base, baseDistance, step, modifier } = penetration;
  return `${base} ${baseDistance}/${step}/${modifier}`;
}
