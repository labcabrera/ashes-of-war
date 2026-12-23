/**
 * Opens every page in both languages, and checks what all of them share. The addresses come from the data, so new entries are covered.
 */
import { globSync, readFileSync } from 'node:fs';
import { expect, test, type Language } from './fixtures';

const BATCH = 25;

const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const idsOf = (kind: string): string[] =>
  globSync(`src/data/${kind}/*/*.json`).sort().map((file) => encodeURIComponent(read(file).id));

interface Chapter {
  id: string;
  children?: Chapter[];
}
const chapters: Chapter[] = read('public/content/rules/index.json').chapters;
const articles: Chapter[] = read('public/content/wiki/index.json').articles;
const companies = idsOf('companies');
const maps = globSync('src/data/maps/*.json').sort().map((file): string => read(file).id);

const addresses = [
  '/', '/units', '/units?view=table', '/units?tab=weapons', '/units?tab=weapons&view=table', '/companies',
  '/army-builder', '/balance', '/campaign', '/wiki', '/rules', '/company-editor', '/maps', '/battles',
  '/units/german-tiger-i/compare/soviet-union-is-2',
  ...chapters.flatMap(({ id, children = [] }) => [`/rules/${id}`, ...children.map((child) => `/rules/${id}/${child.id}`)]),
  ...articles.map(({ id }) => `/wiki/${id}`),
  ...maps.map((id) => `/maps/${id}`),
  ...companies.map((id) => `/companies/${id}`),
  ...['infantry', 'vehicles', 'towed'].flatMap(idsOf).map((id) => `/units/${id}`),
  ...idsOf('weapons').map((id) => `/weapons/${id}`),
];
const batches = Array.from({ length: Math.ceil(addresses.length / BATCH) }, (_, index) =>
  addresses.slice(index * BATCH, (index + 1) * BATCH),
);

/** A translation key left on the page. A dot or a hyphen before it means part of a web address. */
const sections = Object.keys(read('src/i18n/en/translation.json')).join('|');
const untranslated = new RegExp(`(?<![\\w./-])(?:${sections})\\.[a-zA-Z][\\w.-]*`, 'g');

for (const language of ['en', 'es'] satisfies Language[]) {
  test.describe(language, () => {
    test.use({ language });

    batches.forEach((batch, index) => {
      test(`pages from ${index * BATCH + 1} to ${index * BATCH + batch.length}`, async ({ page, pageErrors }) => {
        test.setTimeout(90_000);
        const problems: string[] = [];
        const styles = new Set<string>();
        // Everything a page needs comes with the application.
        await page.route((url) => url.hostname !== 'localhost', (route) => {
          problems.push(`request to ${route.request().url()}`);
          return route.abort();
        });
        for (const address of batch) {
          await page.goto(address);
          const text = await page
            .waitForFunction(() => {
              const main = document.querySelector('main');
              const isLoading = document.querySelector('.MuiCircularProgress-root');
              return !isLoading && main && main.innerText.trim().length > 30 && main.innerText;
            }, null, { timeout: 10_000 })
            .then((handle) => handle.jsonValue(), () => undefined);

          if (!text) problems.push(`${address}: empty`);
          const keys = new Set(String(text).match(untranslated));
          if (keys.size > 0) problems.push(`${address}: untranslated ${[...keys].join(', ')}`);
          // The server answers with the application itself when a content file is missing.
          if (/<!doctype html/i.test(String(text))) problems.push(`${address}: missing content`);
          if (/not found|no encontrad/i.test(String(text))) problems.push(`${address}: not found`);
          const headings = await page.evaluate(() =>
            Array.from(document.querySelectorAll('main h1'), (heading) => {
              const { fontFamily, fontSize, fontWeight } = getComputedStyle(heading);
              return [fontFamily, fontSize, fontWeight].join(' ');
            }),
          );
          if (headings.length !== 1) problems.push(`${address}: ${headings.length} main headings`);
          // The home page is the cover, with a larger title.
          else if (address !== '/') styles.add(headings[0]!);
          // Taken out, so that they are reported once and with their address.
          problems.push(...pageErrors.splice(0).map((error) => `${address}: ${error}`));
        }
        expect(problems).toEqual([]);
        expect(styles.size, 'styles of the main headings').toBeLessThanOrEqual(1);
      });
    });
  });
}

test('no page is wider than a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const wide: string[] = [];
  for (const address of [
    '/', '/units', '/units?view=table', '/units?tab=weapons&view=table', '/units/german-tiger-i', '/companies',
    '/units/german-tiger-i/compare/soviet-union-is-2', '/weapons/german-kwk-36-l56', '/companies/german-infantry-company',
    '/army-builder', '/balance', '/campaign', '/maps', '/maps/river-crossing', '/battles', '/wiki', '/wiki/german-companies', '/rules/introduction',
  ]) {
    await page.goto(address);
    await page.getByRole('main').getByRole('heading').first().waitFor();
    const excess = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (excess > 0) wide.push(`${address}: ${excess}px`);
  }
  expect(wide).toEqual([]);
});
