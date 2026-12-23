/**
 * Building a list from start to finish.
 */
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, storedArmies, test } from './fixtures';

interface StoredNode {
  kind: string;
  slotId?: string;
  unitId?: string;
  quantity?: number;
}
const armies = async (page: Page) =>
  JSON.parse((await storedArmies(page)) ?? '{"armies":[]}').armies as Array<{ mode: string; nodes: StoredNode[] }>;
/** Everything but the ids, which change when a list is imported. */
const shape = (nodes: StoredNode[]) =>
  nodes.map(({ kind, slotId, unitId, quantity }) => ({ kind, slotId, unitId, quantity }));

const points = async (page: Page) => Number(/Points: (\d+)/.exec(await page.getByRole('main').innerText())?.[1]);

async function createList(page: Page, name: string, mode: 'Free' | 'Companies') {
  await page.goto('/army-builder');
  await page.getByRole('button', { name: 'New army' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Army Name').fill(name);
  await dialog.getByRole('radio', { name: new RegExp(`^${mode}`) }).check();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
}

/** Cost shown on the card of a unit in the open dialog. */
async function costOf(page: Page, unit: string) {
  const text = await page.getByRole('button', { name: `Add ${unit}`, exact: true }).innerText();
  return Number(/(\d+) pts/i.exec(text)?.[1]);
}

test('a list keeps the name of its player', async ({ page }) => {
  await createList(page, 'Free force', 'Free');
  await page.getByRole('button', { name: 'List settings' }).click();
  await page.getByLabel('Player name').fill('Ana');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.reload();
  await expect(page.getByRole('main').getByText('Ana', { exact: true })).toBeVisible();
});

test('a free list adds up its units', async ({ page }) => {
  await createList(page, 'Free force', 'Free');
  await page.getByRole('button', { name: 'Add units' }).click();
  const cost = await costOf(page, 'Tiger I');
  expect(cost).toBeGreaterThan(0);
  const add = page.getByRole('button', { name: 'Add Tiger I', exact: true });
  await add.click();
  await add.click();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByText(`Points: ${cost * 2} /`)).toBeVisible();

  await page.getByRole('button', { name: 'Remove: Tiger I' }).click();
  await expect(page.getByText('Points: 0 /')).toBeVisible();
});

test('a company is filled with the keyboard and survives reloading, exporting and importing', async ({ page }) => {
  await createList(page, 'Tank force', 'Companies');
  await page.getByRole('button', { name: 'Add company' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Panzerkompanie/ }).click();
  const missing = page.getByText(/\d+ mandatory units are missing/);
  const missingCount = async () => parseInt(await missing.innerText(), 10);
  const before = await missingCount();
  expect(await points(page)).toBe(0);

  await page.getByRole('main').getByRole('button', { name: /Command tank/ }).last().focus();
  await page.keyboard.press('Enter');
  const cost = await costOf(page, 'Tiger I');
  await page.getByRole('button', { name: 'Add Tiger I', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText(`Points: ${cost} /`)).toBeVisible();
  expect(await missingCount()).toBe(before - 1);

  await page.reload();
  await expect(page.getByText(`Points: ${cost} /`)).toBeVisible();
  expect(await missingCount()).toBe(before - 1);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export list' }).click();
  const buffer = readFileSync(await (await download).path());
  await page.locator('input[type=file]').setInputFiles({ name: 'list.aow.json', mimeType: 'application/json', buffer });
  await expect.poll(async () => (await armies(page)).length).toBe(2);
  const [first, second] = await armies(page);
  expect(shape(second!.nodes)).toEqual(shape(first!.nodes));
});

test('the missing units lead to their slot, and the printable list names them', async ({ page }) => {
  await createList(page, 'Paper force', 'Companies');
  await page.getByRole('button', { name: 'Add company' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Infanteriekompanie/ }).click();
  await page.getByRole('button', { name: 'Infanteriekompanie › Rifle platoon 2 › Rifle squad 1' }).click();
  await expect(page.locator(':focus')).toContainText('Rifle squad 1');
  await expect(page.locator(':focus')).toBeInViewport();

  await page.getByRole('link', { name: 'Printable view' }).click();
  await expect(page.getByText('Paper force').first()).toBeVisible();
  await expect(page.getByText('Unit missing')).toHaveCount(5);
  await expect(page.getByRole('navigation')).toHaveCount(0);
});

test('a new unit drops into its slot and the points count up to the exact total', async ({ page }) => {
  await createList(page, 'Count', 'Companies');
  await page.getByRole('button', { name: 'Add company' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /^Panzerkompanie/ }).click();
  await page.getByRole('button', { name: /Unit missing/ }).first().click();
  const add = page.getByRole('dialog').getByRole('button', { name: /^Add / }).first();
  const cost = Number(/(\d+) pts/i.exec(await add.innerText())?.[1]);
  await page.evaluate(() => {
    const dropped: string[] = [];
    Object.assign(window, { dropped });
    document.addEventListener('animationstart', ({ animationName }) => animationName === 'drop' && dropped.push(animationName));
  });
  await add.click();
  await expect(page.getByRole('status')).toHaveText(new RegExp(`Points: ${cost} /`));
  // The figure that is seen, which counts.
  await expect(page.locator('[aria-hidden]').getByText(String(cost), { exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { dropped: string[] }).dropped)).toEqual(['drop']);
});
