/**
 * Records every game value of the catalogue, so that a change in data, formulas or
 * coefficients never goes unnoticed. Review the diff before updating it with `vitest run -u`.
 */
import { expect, it } from 'vitest';
import { allUnits } from '../../src/data/units';
import { allWeapons } from '../../src/data/weapons';

const byId = <T extends { id: string }>(items: T[]) => [...items].sort((a, b) => a.id.localeCompare(b.id, 'en'));

/** One line per entry and field keeps the diff readable. */
function lines(id: string, value: unknown, path = ''): string[] {
  if (Array.isArray(value)) return [`${id} ${path} ${JSON.stringify(value)}`];
  if (value && typeof value === 'object') {
    return Object.keys(value).sort().flatMap((key) =>
      lines(id, (value as Record<string, unknown>)[key], path ? `${path}.${key}` : key));
  }
  return value === undefined || path === 'id' ? [] : [`${id} ${path} ${JSON.stringify(value)}`];
}

it('keeps the recorded game values', async () => {
  const snapshot = [
    ...byId(allUnits).flatMap(({ id, from, to, cost, hitPoints, movement, armor, resilience, recover, morale, weapons }) =>
      lines(id, { from, to, cost, hitPoints, movement, armor, resilience, recover, morale, weapons })),
    ...byId(allWeapons).flatMap(({ id, profiles }) =>
      profiles.flatMap((profile) => lines(`${id}/${profile.id}`, { ...profile, id: undefined, name: undefined }))),
  ].join('\n');

  await expect(`${snapshot}\n`).toMatchFileSnapshot('../fixtures/catalogue-values.txt');
});
