/**
 * Reads the battles kept in the browser. Whatever cannot be understood is handed back, never dropped in silence.
 */
import type { Unit } from '../types.ts';
import { battleSchema } from './schema.ts';
import type { Battle } from './types.ts';

export const BATTLES_SCHEMA_VERSION = 1;

export interface BattlesStore {
  _version: typeof BATTLES_SCHEMA_VERSION;
  battles: Battle[];
  /** Battles that could not be read, kept as they were until the user discards them. */
  unreadable?: unknown[];
}

/** Returns undefined when the data as a whole is not a store of a known version. */
export function readBattlesStore(raw: unknown, units: ReadonlyMap<string, Unit>): BattlesStore | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const { _version: version, battles: stored, unreadable: kept } = raw as Record<string, unknown>;
  if (version !== BATTLES_SCHEMA_VERSION || !Array.isArray(stored)) return undefined;

  const battles: Battle[] = [];
  const unreadable: unknown[] = Array.isArray(kept) ? [...kept] : [];
  for (const value of stored as unknown[]) {
    const { success, data } = battleSchema.safeParse(value);
    // A unit that is no longer in the catalogue has no values to play with.
    if (success && data.units.every(({ unitId }) => units.has(unitId))) battles.push(data);
    else unreadable.push(value);
  }
  return { _version: BATTLES_SCHEMA_VERSION, battles, ...(unreadable.length > 0 && { unreadable }) };
}
