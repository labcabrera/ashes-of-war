/**
 * Dialog with the rules of the keywords of a unit.
 */
import { expect, test } from './fixtures';

const UNIT = '/units/german-sd-kfz-251-1';

test('a keyword opens its rule, moves to another and returns the focus', async ({ page, isMobile }) => {
  await page.goto(UNIT);
  const keyword = page.getByRole('main').getByRole('button', { name: 'Transport (10)' });
  await keyword.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Transport (10)' });
  await expect(dialog.getByText('In this unit, X is 10.')).toBeVisible();
  const excess = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(excess).toBeLessThanOrEqual(0);
  if (isMobile) {
    const box = (await dialog.boundingBox())!;
    expect(Math.round(box.y + box.height)).toBe(page.viewportSize()!.height);
    expect(box.y).toBeGreaterThan(50);
  }

  await dialog.getByRole('button', { name: 'Half-track' }).press('Enter');
  await expect(page.getByRole('dialog', { name: 'Half-track' }).getByText(/still to be written/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(keyword).toBeFocused();
});

test('the dialog leads to the rules and to the units with the keyword', async ({ page }) => {
  await page.goto(UNIT);
  const open = () => page.getByRole('main').getByRole('button', { name: 'Transport (10)' }).click();
  await open();
  await page.getByRole('link', { name: 'See in the rules' }).click();
  await expect(page).toHaveURL(/\/rules\/keywords#transport$/);
  await expect(page.getByRole('heading', { name: 'Transport X' })).toBeInViewport();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`${UNIT}$`));

  await open();
  await page.getByRole('link', { name: 'Units with this keyword' }).click();
  await expect(page).toHaveURL(/\/units\?keyword=transport$/);
  await expect(page.getByRole('main').getByText(/^3 units/)).toBeVisible();
});
