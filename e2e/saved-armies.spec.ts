/**
 * Lists saved by published versions. When a version changes the format, add a file with a list
 * saved by it to e2e/saved. Never edit the existing ones: players have data like that.
 */
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { ARMIES_KEY, expect, storedArmies, test } from './fixtures';

const store = async (page: Page, value: string) => {
  await page.goto('/');
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [ARMIES_KEY, value]);
};

const saved: Array<{ version: string; units: Record<string, number>; texts: string[] }> = [
  {
    version: '0.1.1',
    units: { 'soviet-union-is-2': 2, 'soviet-union-rifle-squad': 3 },
    texts: ['Guards spearhead', 'Rifles'],
  },
  {
    version: '0.1.2',
    units: {
      'german-kompanietrupp': 1, 'german-wehrmacht-grenadier-squad': 2, 'german-mg42-team': 1,
      'german-tiger-i': 1, 'german-sniper-01': 1,
    },
    texts: ['1. Kompanie', 'MG42 Team', 'Tiger I'],
  },
  {
    version: '0.2.0',
    units: { 'german-kompanietrupp': 1, 'german-wehrmacht-grenadier-squad': 1, 'german-tiger-i': 2 },
    texts: ['Reserve', 'Ace'],
  },
];

for (const { version, units, texts } of saved) {
  test(`a list saved by ${version} keeps its units`, async ({ page }) => {
    await store(page, readFileSync(`e2e/saved/${version}.json`, 'utf8'));
    await page.goto('/army-builder?army=saved');
    for (const text of texts) await expect(page.getByRole('main').getByText(text).first()).toBeVisible();

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export all' }).click();
    const { armies } = JSON.parse(readFileSync(await (await download).path(), 'utf8'));
    const totals: Record<string, number> = {};
    for (const { unitId, quantity } of armies[0].nodes) {
      if (unitId) totals[unitId] = (totals[unitId] ?? 0) + quantity;
    }
    expect(totals).toEqual(units);
  });
}

test('data from a later version is reported and left untouched', async ({ page }) => {
  const later = '{"_version":999,"armies":[{"id":"future"}]}';
  await store(page, later);
  await page.goto('/army-builder');
  await expect(page.getByText(/cannot be read/)).toBeVisible();
  expect(await storedArmies(page)).toBe(later);
});
