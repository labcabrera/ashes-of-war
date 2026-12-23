/**
 * Pages of the catalogue: units and weapons are divided in the same way.
 */
import { expect, test } from './fixtures';

const PER_PAGE = 48;

for (const { tab, address, link } of [
  { tab: 'units', address: '/units', link: /^\/units\/[^/]+$/ },
  { tab: 'weapons', address: '/units?tab=weapons', link: /^\/weapons\/[^/]+$/ },
]) {
  test(`${tab} are divided in pages`, async ({ page }) => {
    await page.goto(address);
    const cards = page.locator('main .MuiCard-root');
    const pages = page.getByRole('navigation', { name: /pagination/i });
    const total = Number.parseInt(await page.getByText(/^\d+ (units|weapons)$/).innerText(), 10);
    const last = Math.ceil(total / PER_PAGE);
    expect(last).toBeGreaterThan(1);
    await expect(cards).toHaveCount(PER_PAGE);
    const first = await cards.first().innerText();

    await pages.getByRole('button', { name: `Go to page ${last}`, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`page=${last}`));
    await expect(cards).toHaveCount(total - PER_PAGE * (last - 1));
    await expect(cards.first()).not.toHaveText(first);

    // The page is kept when coming back from a profile.
    await cards.first().getByRole('button').click();
    await expect(page).toHaveURL(({ pathname }) => link.test(pathname));
    await page.goBack();
    await expect(cards).toHaveCount(total - PER_PAGE * (last - 1));

    // The table shows them all.
    await page.getByRole('button', { name: 'Table' }).click();
    await expect(page).not.toHaveURL(/page=/);
    await expect(pages).toHaveCount(0);
  });
}
