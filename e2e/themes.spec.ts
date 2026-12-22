/**
 * Choosing the theme of the application.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const ground = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const SOVIET = 'rgb(23, 17, 15)';

test('the theme changes at once, is remembered and leaves the filters and the printed list alone', async ({ page }) => {
  await page.goto('/units?faction=german');
  const units = page.getByText(/^\d+ units$/);
  const count = await units.innerText();
  expect(await ground(page)).not.toBe(SOVIET);

  // With the keyboard: the menu opens at the current theme, the last one.
  await page.getByRole('button', { name: 'Choose theme' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitemradio', { name: 'Allies' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect.poll(() => ground(page)).toBe(SOVIET);
  await expect(page).toHaveURL(/faction=german/);
  await expect(units).toHaveText(count);

  await page.reload();
  expect(await ground(page)).toBe(SOVIET);

  await page.goto('/army-builder/print/none');
  await expect.poll(() => ground(page)).toBe('rgb(255, 255, 255)');
});

test('the focus can be seen when moving with the keyboard', async ({ page }) => {
  await page.goto('/units');
  await expect(page.getByRole('main').locator('.MuiCard-root').first()).toBeVisible();
  const unmarked = new Set<string>();
  let cards = 0;
  for (let step = 0; step < 60 && cards < 2; step++) {
    await page.keyboard.press('Tab');
    const { mark, name, isCard } = await page.evaluate(() => {
      const element = document.activeElement!;
      const card = element.matches('.MuiCardActionArea-root') ? element.closest('.MuiCard-root') : null;
      // Text fields and checkboxes: the mark is on the element around the input.
      const holder = card ?? element.closest('.Mui-focusVisible, .MuiInputBase-root') ?? element;
      const { outlineStyle, outlineWidth } = getComputedStyle(holder);
      const isField = holder.matches('.MuiInputBase-root, .MuiSlider-thumb');
      return { mark: isField || (outlineStyle === 'solid' && outlineWidth === '3px'), name: element.outerHTML.slice(0, 120), isCard: !!card };
    });
    if (!mark) unmarked.add(name);
    if (isCard) cards++;
  }
  expect([...unmarked]).toEqual([]);
  expect(cards).toBe(2);
});
