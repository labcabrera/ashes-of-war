import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import rules from '../../public/content/rules/index.json';
import wiki from '../../public/content/wiki/index.json';
import i18n from '../../src/i18n';

interface Page {
  titleKey: string;
  files: Record<string, string>;
  children?: Page[];
}

it('has the files and titles of every rules chapter and wiki article', () => {
  const pages = [...(rules.chapters as Page[]), ...(wiki.articles as Page[])].flatMap((page) => [page, ...(page.children ?? [])]);
  const files = pages.flatMap((page) => Object.values(page.files));
  const images = wiki.articles.map(({ imageUrl }) => imageUrl);
  const hasTitle = (key: string) => ['en', 'es'].every((lng) => i18n.exists(key, { lng, fallbackLng: [] }));

  expect([...files, ...images].filter((file) => !existsSync(`public${file}`))).toEqual([]);
  expect(pages.map(({ titleKey }) => titleKey).filter((key) => !hasTitle(key))).toEqual([]);
});
