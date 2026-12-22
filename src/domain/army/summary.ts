/**
 * What a company type looks like before it is chosen: its main unit and the least it takes.
 */
import type { CompanyRule, CompanySlot, CompanyType, Unit } from '../types.ts';
import { isAvailable, unitFitsSlot } from './slots.ts';

export interface CompanySummary {
  /** Unit that stands for the company: the newest one of the slot with most mandatory units. */
  cover?: Unit;
  mandatoryUnits: number;
  /** Points of the cheapest complete company, unless a mandatory slot cannot be filled that year. */
  minimumPoints?: number;
}

/** Mandatory slots with their number of units, counting those of every mandatory group. */
const mandatorySlots = (rules: CompanyRule[], groups = 1): Array<{ slot: CompanySlot; count: number }> =>
  rules.flatMap((rule) => {
    const count = rule.min * groups;
    if (count === 0) return [];
    return rule.children ? mandatorySlots(rule.children, count) : [{ slot: rule, count }];
  });

export function companySummary(type: CompanyType, units: readonly Unit[], year?: number): CompanySummary {
  const slots = mandatorySlots(type.rules).map(({ slot, count }) => {
    const fitting = units.filter((unit) => unitFitsSlot(unit, slot, type.faction));
    return { count, fitting, available: fitting.filter((unit) => isAvailable(unit, year)) };
  });
  const main = [...slots].sort((a, b) => b.count - a.count)[0];
  const candidates = main?.available.length ? main.available : main?.fitting;
  return {
    cover: candidates && [...candidates].sort((a, b) => b.from - a.from || a.id.localeCompare(b.id, 'en'))[0],
    mandatoryUnits: slots.reduce((sum, { count }) => sum + count, 0),
    minimumPoints: slots.every(({ available }) => available.length > 0)
      ? slots.reduce((sum, { count, available }) => sum + count * Math.min(...available.map(({ cost }) => cost)), 0)
      : undefined,
  };
}
