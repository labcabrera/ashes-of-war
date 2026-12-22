/**
 * Reading the rules and the wiki: sections, current chapter, titles and language.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** Distance between a section and what covers the top of the page. */
const roomAbove = (page: Page) =>
  page.evaluate(() => {
    const section = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    // The text may not have arrived yet.
    if (!section) return Infinity;
    const covers = Array.from(document.querySelectorAll('header, main .MuiPaper-root'), (element) => ({ element, box: element.getBoundingClientRect() }))
      .filter(({ element, box }) => getComputedStyle(element).position === 'sticky' && box.left <= section.getBoundingClientRect().left + 5 && box.right > section.getBoundingClientRect().left)
      .map(({ box }) => box.bottom);
    return section.getBoundingClientRect().top - Math.max(...covers);
  });
const expectAtTop = async (page: Page) => {
  await expect.poll(() => roomAbove(page)).toBeLessThan(60);
  // It stays there: the position saved for the page must not undo the jump.
  await page.waitForTimeout(300);
  const room = await roomAbove(page);
  expect(room).toBeGreaterThanOrEqual(0);
  expect(room).toBeLessThan(60);
};

for (const address of ['/rules/shooting', '/wiki/german-companies']) {
  test(`the contents of ${address} lead to their sections`, async ({ page, context }) => {
    await page.goto(address);
    const links = page.locator('#toc a');
    await links.nth(1).click();
    await expectAtTop(page);
    const shared = page.url();

    await page.goBack();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await links.nth(2).click();
    await expectAtTop(page);

    const other = await context.newPage();
    await other.goto(shared);
    await expectAtTop(other);
    await other.close();
  });
}

test('the current chapter can be seen in the list', async ({ page }) => {
  await page.goto('/rules/shooting');
  const current = page.getByRole('navigation', { name: 'Chapters' }).locator('.Mui-selected, [aria-current]');
  await expect(current).toHaveText('Shooting');
  await expect(current).toBeInViewport({ ratio: 1 });
});

test('the rules are marked in the header in every chapter', async ({ page, isMobile }) => {
  await page.goto('/rules/shooting/light-fire');
  if (isMobile) await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(page.getByRole('link', { name: 'Rules', exact: true }).and(page.locator('[aria-current="page"]'))).toBeVisible();
});

test('a text in another language says so', async ({ page }) => {
  const notice = page.getByText('only available in Spanish');
  await page.goto('/rules/introduction');
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  await expect(notice).toHaveCount(0);
  await page.goto('/rules/shooting');
  await expect(notice).toBeVisible();
  await expect(page.locator('main [lang="es"]')).toBeVisible();
  await page.goto('/wiki/german-companies');
  await expect(notice).toBeVisible();

  await page.getByRole('button', { name: 'Change language' }).click();
  await page.getByRole('menuitem', { name: /Español/ }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
});

test('the title of the tab follows the page', async ({ page }) => {
  for (const [address, title] of [
    ['/', 'Ashes of War'],
    ['/rules/shooting', 'Shooting · Ashes of War'],
    ['/units/german-tiger-i', 'Tiger I · Ashes of War'],
    ['/companies', 'Companies · Ashes of War'],
  ] as const) {
    await page.goto(address);
    await expect(page).toHaveTitle(title);
  }
  await page.getByRole('link', { name: 'Ashes of War' }).first().click();
  await expect(page).toHaveTitle('Ashes of War');
});
