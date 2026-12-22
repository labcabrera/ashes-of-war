/**
 * Decides which game values the ruleset calculates for an entry. The schemas reject stored
 * copies of them, and `deriveCatalogue` calculates exactly these.
 */
import type { UnitEntry } from '../schema/unit.ts';

export type CalculatedField = 'cost' | 'hitPoints' | 'movement' | 'armor' | 'toHit';

export function calculatedFields(entry: Pick<UnitEntry, 'type' | 'historical'>): ReadonlySet<CalculatedField> {
  const fields = new Set<CalculatedField>(['toHit']);
  const historical = entry.historical;
  if (historical && 'speedKmh' in historical && historical.speedKmh) fields.add('movement');
  if (historical && 'armor' in historical && historical.armor) fields.add('armor');
  if (entry.type !== 'infantry' && entry.type !== 'aircraft' && !entry.type.startsWith('towed-')) {
    fields.add('hitPoints').add('cost');
  }
  return fields;
}
