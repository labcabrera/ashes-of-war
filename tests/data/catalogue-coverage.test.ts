/**
 * Main kinds of units that the catalogue must offer for each faction, as a player would filter them.
 */
import { describe, expect, it } from 'vitest';
import { allUnits } from '../../src/data/catalogue';
import enDescriptions from '../../src/i18n/en/descriptions.json';
import esDescriptions from '../../src/i18n/es/descriptions.json';

describe('catalogue coverage', () => {
  it.each(['german', 'soviet-union', 'united-states'])('has every main kind of unit of %s', (faction) => {
    const units = allUnits.filter((unit) => unit.faction === faction);
    const types = new Set(units.map(({ type }) => type));

    expect([...types]).toEqual(expect.arrayContaining(['infantry', 'tank', 'towed-anti-tank']));
    expect(types.has('tank-destroyer') || types.has('assault-gun')).toBe(true);
    expect(types.has('towed-artillery') || types.has('sp-artillery')).toBe(true);
    expect(units.some(({ roles }) => roles?.includes('reconnaissance'))).toBe(true);
  });

  it('lists the early Soviet tanks among those available in 1941', () => {
    const ids = allUnits
      .filter(({ faction, type, from, to }) => faction === 'soviet-union' && type === 'tank' && from <= 1941 && to >= 1941)
      .map(({ id }) => id);

    expect(ids).toEqual(
      expect.arrayContaining(['soviet-union-kv-1-1941', 'soviet-union-t-26-1933', 'soviet-union-bt-7', 'soviet-union-t-60']),
    );
  });

  it('describes the new American units in both languages', () => {
    const ids = allUnits.filter(({ faction, id }) => faction === 'united-states' && !/m3-stuart|m4(a\d)?-sherman$/.test(id)).map(({ id }) => id);

    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(enDescriptions.units).toHaveProperty(id);
      expect(esDescriptions.units).toHaveProperty(id);
    }
  });
});
