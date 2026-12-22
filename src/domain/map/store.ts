/**
 * Reads saved and exported maps. Whatever cannot be understood is handed back, never dropped in silence.
 */
import { mapSchema } from './schema.ts';
import type { BattleMap } from './types.ts';

export const MAPS_SCHEMA_VERSION = 1;

/** What the browser keeps, and also the contents of the files, which have one or more maps. */
export interface MapsStore {
  _version: typeof MAPS_SCHEMA_VERSION;
  maps: BattleMap[];
  /** Maps that could not be read, kept as they were until the user discards them. */
  unreadable?: unknown[];
}

/** Returns undefined when the data as a whole is not a map store of a known version. */
export function readMapsStore(raw: unknown): MapsStore | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const { _version: version, maps: stored, unreadable: kept } = raw as Record<string, unknown>;
  if (version !== MAPS_SCHEMA_VERSION || !Array.isArray(stored)) return undefined;

  const maps: BattleMap[] = [];
  const unreadable: unknown[] = Array.isArray(kept) ? [...kept] : [];
  for (const value of stored as unknown[]) {
    const { success, data } = mapSchema.safeParse(value);
    if (success) maps.push(data);
    else unreadable.push(value);
  }
  return { _version: MAPS_SCHEMA_VERSION, maps, ...(unreadable.length > 0 && { unreadable }) };
}
