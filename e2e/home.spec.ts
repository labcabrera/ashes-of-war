import { expect, test } from './fixtures';

test('the home page leads to the units', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('main').getByRole('link', { name: /units/i }).first().click();
  await expect(page).toHaveURL(/\/units/);
});
