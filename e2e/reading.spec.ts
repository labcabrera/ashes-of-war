/**
 * Reading the rules and the wiki: sections, current chapter, titles and language.
 */
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const textsIn = (page: Page, name = 'Chapters') => page.getByRole('navigation', { name, exact: true });
const sectionsIn = (page: Page) => page.getByRole('navigation', { name: 'On this page' });
/** The sections are always in sight on a computer, and behind a button on a phone. */
const chooseSection = async (page: Page, index: number, isMobile: boolean) => {
  if (isMobile) await page.getByRole('button', { name: 'On this page' }).click();
  await sectionsIn(page).getByRole('link').nth(index).click();
  if (isMobile) await expect(page.getByRole('dialog')).toHaveCount(0);
};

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
  test(`the contents of ${address} lead to their sections`, async ({ page, context, isMobile }) => {
    await page.goto(address);
    await chooseSection(page, 1, isMobile);
    await expectAtTop(page);
    const shared = page.url();

    await page.goBack();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await chooseSection(page, 2, isMobile);
    await expectAtTop(page);
    // The same one again, after moving away.
    await page.evaluate(() => window.scrollTo(0, 0));
    await chooseSection(page, 2, isMobile);
    await expectAtTop(page);

    const other = await context.newPage();
    await other.goto(shared);
    await expectAtTop(other);
    await other.close();
  });
}

test('the current chapter can be seen in the list', async ({ page, isMobile }) => {
  await page.goto('/rules/keywords');
  if (isMobile) await page.getByRole('button', { name: 'Chapters: Keywords' }).click();
  const current = textsIn(page).locator('[aria-current="page"]');
  await expect(current).toHaveText('Keywords');
  await expect(current).toBeInViewport({ ratio: 0.9 });
});

test('a chapter is a link: it opens in another tab, or here at its top', async ({ page, context, isMobile }) => {
  await page.goto('/rules/shooting');
  await page.evaluate(() => window.scrollTo(0, 1500));
  if (isMobile) await page.getByRole('button', { name: 'Chapters: Shooting' }).click();
  const movement = textsIn(page).getByRole('link', { name: 'Movement' });
  const opened = context.waitForEvent('page');
  await movement.click({ modifiers: ['ControlOrMeta'] });
  await expect(await opened).toHaveURL(/\/rules\/movement$/);
  await expect(page).toHaveURL(/\/rules\/shooting$/);

  await movement.click();
  await expect(page).toHaveURL(/\/rules\/movement$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('the list opens and closes with the keyboard', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the lists are always in sight');
  await page.goto('/rules/shooting');
  for (const name of ['Chapters: Shooting', 'On this page']) {
    const button = page.getByRole('button', { name });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(button).toBeFocused();
  }
});

test('the section being read is marked', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the list is closed while reading');
  await page.goto('/rules/keywords');
  const marked = sectionsIn(page).locator('[aria-current="location"]');
  await expect(marked).toHaveCount(0);
  const scrollTo = (title: string) =>
    page.getByRole('article').getByRole('heading', { name: title }).evaluate((heading) => window.scrollBy(0, heading.getBoundingClientRect().top - 84));
  for (const title of ['Artillery Observer', 'Independent', 'Radio']) {
    await scrollTo(title);
    await expect(marked).toHaveText(title);
    await expect(marked).toBeInViewport({ ratio: 1 });
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(marked).toHaveText('Unreliable X');
});

test('a text without sections has no list of them', async ({ page }) => {
  await page.goto('/rules/morale');
  await expect(page.getByRole('article')).toBeVisible();
  await expect(sectionsIn(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'On this page' })).toHaveCount(0);
});

test('the texts can be read in order', async ({ page }) => {
  await page.goto('/rules/introduction');
  const previous = page.getByRole('link', { name: /^Previous/ });
  const next = page.getByRole('link', { name: /^Next/ });
  await expect(previous).toHaveCount(0);
  await next.click();
  await expect(page).toHaveURL(/\/rules\/unit-types$/);
  await expect(next).toHaveText(/Infantry/);
  await next.click();
  await expect(page).toHaveURL(/\/rules\/unit-types\/infantry$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(previous).toHaveText(/Unit Types/);

  await page.goto('/wiki/soviet-army-composition');
  await expect(previous).toBeVisible();
  await expect(next).toHaveCount(0);
});

test('an unknown text says so and offers the others', async ({ page, isMobile }) => {
  for (const [address, name] of [['/rules/nothing', 'Chapters'], ['/wiki/nothing', 'Articles']] as const) {
    await page.goto(address);
    await expect(page.getByRole('heading', { level: 1, name: 'Text not found' })).toBeVisible();
    if (isMobile) await page.getByRole('button', { name, exact: true }).click();
    await expect(textsIn(page, name).getByRole('link').first()).toBeVisible();
  }
});

/** Characters of each full line of the paragraphs, on average. */
const charactersPerLine = (page: Page) =>
  page.evaluate(() => {
    const lines: number[] = [];
    for (const paragraph of Array.from(document.querySelectorAll('article .sect1 > .sectionbody > .paragraph > p'))) {
      const count = Math.round(paragraph.getBoundingClientRect().height / parseFloat(getComputedStyle(paragraph).lineHeight));
      // The last line is not full, and counts as half.
      if (count >= 3) lines.push(paragraph.textContent!.length / (count - 0.5));
    }
    return lines.reduce((sum, length) => sum + length, 0) / lines.length;
  });

test('the lines have a comfortable length', async ({ page, isMobile }) => {
  for (const width of isMobile ? [390] : [1000, 1200, 1400, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const address of ['/rules/introduction', '/rules/movement', '/wiki/german-companies']) {
      await page.goto(address);
      await expect(page.getByRole('article')).toBeVisible();
      const length = await charactersPerLine(page);
      expect(length, `${address} at ${width}`).toBeLessThanOrEqual(80);
      if (width >= 1400) expect(length, `${address} at ${width}`).toBeGreaterThanOrEqual(60);
    }
  }
});

test('the cells of a table have the same space above and below', async ({ page }) => {
  await page.goto('/rules/shooting');
  const uneven = await page.locator('article td.tableblock').evaluateAll((cells) =>
    cells.map((cell) => {
      const [box, text] = [cell, cell.querySelector('p')!].map((element) => element.getBoundingClientRect());
      const row = cell.parentElement!.getBoundingClientRect();
      // Cells beside a higher one have more room below.
      const isHighest = Math.max(...Array.from(cell.parentElement!.querySelectorAll('p'), (p) => p.getBoundingClientRect().height)) === text!.height;
      return isHighest && row.height > 0 ? Math.abs(text!.top - box!.top - (box!.bottom - text!.bottom)) : 0;
    }).filter((difference) => difference > 2));
  expect(uneven).toEqual([]);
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
  await expect(page.locator('article > [lang="es"]')).toBeVisible();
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
