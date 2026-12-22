/**
 * Unit ids renamed since a published release, mapped to their current catalogue id.
 * Saved armies store unit ids, so every rename of a published unit needs an entry here.
 */
const RENAMED_UNIT_IDS: ReadonlyMap<string, string> = new Map([
  ['panzergrenadier-squad', 'german-panzergrenadier-squad'],
  ['german-tank-01', 'german-panzer-iv-g'],
  ['soviet-rifle-squad', 'soviet-union-rifle-squad'],
  ['soviet-assault-squad', 'soviet-union-assault-squad'],
  ['soviet-guards-rifle-squad', 'soviet-union-guards-rifle-squad'],
  ['soviet-heavy-mg-team', 'soviet-union-heavy-mg-team'],
  ['soviet-field-medic', 'soviet-union-field-medic'],
  ['soviet-sniper', 'soviet-union-sniper'],
  ['soviet-t-34-76-1940', 'soviet-union-t-34-76-1940'],
  ['soviet-t-34-76-1941', 'soviet-union-t-34-76-1941'],
  ['soviet-t-34-76-1942', 'soviet-union-t-34-76-1942'],
  ['soviet-t-34-76-1943', 'soviet-union-t-34-76-1943'],
  ['soviet-t-34-85', 'soviet-union-t-34-85'],
  ['soviet-is-1', 'soviet-union-is-1'],
  ['soviet-is-2', 'soviet-union-is-2'],
  ['soviet-122mm-howitzer-m1938', 'soviet-union-122mm-howitzer-m1938'],
]);

export const renamedUnitIds: readonly string[] = [...RENAMED_UNIT_IDS.keys()];

/** Returns the current id of a renamed unit, or the same id when no rename is known. */
export function resolveUnitId(unitId: string): string {
  return RENAMED_UNIT_IDS.get(unitId) ?? unitId;
}
