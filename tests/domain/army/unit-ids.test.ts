/**
 * Ensures unit ids published in a release can still be resolved to a catalogue unit.
 */
import { describe, expect, it } from 'vitest';
import { allUnits } from '../../../src/data/catalogue';
import { renamedUnitIds, resolveUnitId } from '../../../src/domain/army/unit-ids';
import publishedUnitIds from '../../fixtures/unit-ids-0.1.1.json';

const currentIds = new Set(allUnits.map((unit) => unit.id));

describe('renamed unit ids', () => {
  it('resolves every unit id published in 0.1.1 to a current unit', () => {
    expect(publishedUnitIds).toHaveLength(49);
    expect(publishedUnitIds.filter((id) => !currentIds.has(resolveUnitId(id)))).toEqual([]);
  });

  it('never redirects an id that exists in the current catalogue', () => {
    expect(renamedUnitIds.filter((id) => currentIds.has(id))).toEqual([]);
  });

  it('returns unknown ids unchanged', () => {
    expect(resolveUnitId('unit-that-never-existed')).toBe('unit-that-never-existed');
  });
});
