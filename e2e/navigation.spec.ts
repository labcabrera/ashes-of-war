import { expect, test } from './fixtures';

test('the home page leads to the units', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('main').getByRole('link', { name: /units/i }).first().click();
  await expect(page).toHaveURL(/\/units/);
});

test('a shared search shows the same units, also when coming back from a profile', async ({ page }) => {
  await page.goto('/units?faction=german&type=tank&name=tiger');
  const main = page.getByRole('main');
  await expect(main.getByText('Tiger I', { exact: true })).toBeVisible();
  await expect(main.getByText('Panther Ausf. G')).toHaveCount(0);

  await main.getByText('Tiger I', { exact: true }).click();
  await expect(page).toHaveURL(/\/units\/german-tiger-i/);
  await page.goBack();
  await expect(page).toHaveURL(/name=tiger/);
  await expect(main.getByText('Tiger I', { exact: true })).toBeVisible();
});

test('the chosen language is kept', async ({ page }) => {
  await page.goto('/companies');
  await expect(page.getByRole('heading', { name: 'Companies', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Change language' }).click();
  await page.getByRole('menuitem', { name: /Español/ }).click();
  await expect(page.getByRole('heading', { name: 'Compañías', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Compañías', exact: true })).toBeVisible();
});
