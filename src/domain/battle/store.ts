/**
 * Reads the battles kept in the browser. Whatever cannot be understood is handed back, never dropped in silence.
 */
import type { Unit } from '../types.ts';
import { battleSchema } from './schema.ts';
import type { Battle } from './types.ts';

export const BATTLES_SCHEMA_VERSION = 11;
/** Version 2 only added the names of the players, version 3 the saves of some checks, version 4 the die of penetration and the hits that destroy,
 * version 5 who helps a unit to recover, version 6 the cover chosen by the players, version 7 the sides of the computer, version 8 the objectives, the points and the turns,
 * version 9 the organisation that each penetration takes, version 10 what a vehicle fires in its turn, and version 11 the units with the HQ ability. */
const READ_VERSIONS: readonly unknown[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, BATTLES_SCHEMA_VERSION];

export interface BattlesStore {
  _version: typeof BATTLES_SCHEMA_VERSION;
  battles: Battle[];
  /** Battles that could not be read, kept as they were until the user discards them. */
  unreadable?: unknown[];
}

/** Until version 10 the units of command had the ability by themselves: they keep it. */
const withPosts = (battle: Battle, units: ReadonlyMap<string, Unit>): Battle => ({
  ...battle,
  units: battle.units.map((unit) => (units.get(unit.unitId)?.roles?.includes('command') ? { ...unit, command: 'company' } : unit)),
});

/** Returns undefined when the data as a whole is not a store of a known version. */
export function readBattlesStore(raw: unknown, units: ReadonlyMap<string, Unit>): BattlesStore | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const { _version: version, battles: stored, unreadable: kept } = raw as Record<string, unknown>;
  if (!READ_VERSIONS.includes(version) || !Array.isArray(stored)) return undefined;

  const isBeforePosts = (version as number) < 11;
  const battles: Battle[] = [];
  const unreadable: unknown[] = Array.isArray(kept) ? [...kept] : [];
  for (const value of stored as unknown[]) {
    const { success, data } = battleSchema.safeParse(value);
    // A unit that is no longer in the catalogue has no values to play with.
    if (success && data.units.every(({ unitId }) => units.has(unitId))) battles.push(isBeforePosts ? withPosts(data, units) : data);
    else unreadable.push(value);
  }
  return { _version: BATTLES_SCHEMA_VERSION, battles, ...(unreadable.length > 0 && { unreadable }) };
}
