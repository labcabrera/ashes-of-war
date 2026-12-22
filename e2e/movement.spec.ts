/**
 * Page changes: their animation, the position of the page and the preference for less motion.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const scrollOf = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** Counts the page changes with a photograph on both sides, which is the one that travels. */
async function watchPhotographs(page: Page) {
  await page.addInitScript(() => {
    const seen: number[] = [];
    Object.assign(window, { seen });
    const start = document.startViewTransition;
    if (!start) return;
    document.startViewTransition = (update) => {
      const transition = start.call(document, update);
      transition.ready.then(() => {
        const moving = document.getAnimations().map(({ effect }) => (effect as KeyframeEffect).pseudoElement);
        seen.push(['old', 'new'].filter((side) => moving.includes(`::view-transition-${side}(photo)`)).length);
      }, () => seen.push(-1));
      return transition;
    };
  });
  return () => page.evaluate(() => (window as unknown as { seen: number[] }).seen);
}

for (const { list, card, profile } of [
  { list: '/units?name=tiger', card: /Tiger I\b/, profile: /\/units\/german-tiger-i/ },
  { list: '/companies', card: /Panzerkompanie/, profile: /\/companies\/german/ },
]) {
  test(`the photograph travels from ${list} to its profile and back, with the keyboard`, async ({ page }) => {
    const photographs = await watchPhotographs(page);
    await page.goto(list);
    await page.getByRole('main').getByRole('button', { name: card }).first().press('Enter');
    await expect(page).toHaveURL(profile);
    await expect.poll(photographs).toEqual([2]);
    await page.goBack();
    await expect.poll(photographs).toEqual([2, 2]);
    await expect(page.getByRole('button', { name: card }).first()).toBeVisible();
  });
}

test('profiles open at the top, and going back returns to the same units', async ({ page }) => {
  await page.goto('/units');
  const card = page.getByRole('main').getByRole('button', { name: /75 mm|7\.5 cm|8\.8 cm/ }).first();
  await card.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 700));
  const before = await scrollOf(page);
  expect(before).toBeGreaterThan(300);
  // The page may move to reach the card, so the position is taken when leaving.
  await page.evaluate(() => document.querySelectorAll<HTMLElement>('main .MuiCardActionArea-root')[4]?.click());
  await expect(page).toHaveURL(/\/units\/./);
  await expect.poll(() => scrollOf(page)).toBe(0);

  await page.goBack();
  await expect(page).toHaveURL(/\/units$/);
  await expect.poll(() => scrollOf(page)).toBe(before);

  await page.evaluate(() => document.querySelectorAll<HTMLElement>('main .MuiCardActionArea-root')[4]?.click());
  await page.getByRole('link', { name: /back/i }).click();
  await expect(page).toHaveURL(/\/units$/);
  await expect.poll(() => scrollOf(page)).toBe(before);
});

test('changing the filters does not move the page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the filters are in a drawer');
  await page.goto('/units');
  await page.getByRole('checkbox', { name: /Soviet Union/ }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 120));
  await page.getByRole('checkbox', { name: /Soviet Union/ }).check();
  await expect(page).toHaveURL(/faction=soviet-union/);
  expect(await scrollOf(page)).toBe(120);
});

test('no section opens with a loading screen', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    new MutationObserver(() => {
      if (document.querySelector('.MuiCircularProgress-root')) seen.push(location.pathname);
      if (!document.querySelector('main')?.textContent) seen.push(`empty ${location.pathname}`);
    }).observe(document.body, { childList: true, subtree: true });
  });
  const footer = page.getByRole('contentinfo');
  for (const [name, address] of [['Rules', /rules/], ['Unit', /units/], ['Army', /army-builder/], ['Wiki', /wiki/], ['Balance', /balance/]] as const) {
    await footer.getByRole('link', { name: new RegExp(name, 'i') }).click();
    await expect(page).toHaveURL(address);
  }
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual([]);
});

test.describe('with less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('nothing moves', async ({ page }) => {
    for (const address of ['/', '/units/german-tiger-i', '/companies/german-infantry-company', '/army-builder']) {
      await page.goto(address);
      await page.getByRole('main').getByRole('heading').first().waitFor();
      const moving = await page.evaluate(() =>
        document.getAnimations().filter((animation) => Number(animation.effect?.getComputedTiming().endTime) > 50).length,
      );
      expect(moving, address).toBe(0);
    }
  });
});
