import { expect, it } from 'vitest';
import { allCompanies, allUnits, companiesById } from '../../../src/data/catalogue';
import { companySummary } from '../../../src/domain/army/summary';

const summary = (id: string, year?: number) => companySummary(companiesById.get(id)!, allUnits, year);
const cheapest = (accepts: (unit: (typeof allUnits)[number]) => boolean) =>
  Math.min(...allUnits.filter((unit) => unit.faction === 'german' && accepts(unit)).map(({ cost }) => cost));

it('counts the mandatory units of every group and their minimum cost', () => {
  const { mandatoryUnits, minimumPoints } = summary('german-infantry-company');
  expect(mandatoryUnits).toBe(5);
  expect(minimumPoints).toBe(
    cheapest(({ roles }) => !!roles?.includes('command')) + 4 * cheapest(({ roles }) => !!roles?.includes('rifle')),
  );
  expect(summary('german-panzergrenadier-company').mandatoryUnits).toBe(5);
});

it('takes the cover from the main slot and the year of the list', () => {
  expect(summary('german-infantry-company').cover?.roles).toEqual(['rifle']);
  const { cover } = summary('german-tank-company', 1941);
  expect(cover?.type).toBe('tank');
  expect(cover!.from).toBeLessThanOrEqual(1941);
});

it('has a cover for every company, even in a year when it cannot be completed', () => {
  expect(allCompanies.filter(({ id }) => !summary(id).cover)).toEqual([]);
  expect(summary('german-infantry-company', 1900)).toMatchObject({ cover: expect.anything(), minimumPoints: undefined });
});
