import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import rules from '../../public/content/rules/index.json';
import wiki from '../../public/content/wiki/index.json';
import i18n from '../../src/i18n';
import { convertToHtml, ruleOf, sectionsOf } from '../../src/utils/asciidoc';
import { articleEntries, chapterEntries, neighbours } from '../../src/utils/content';

const chapters = chapterEntries(rules.chapters, 'es');
const paths = (path: string) => {
  const { previous, next } = neighbours(chapters, path);
  return [previous?.path, next?.path];
};
const sections = (source: string) => sectionsOf(convertToHtml(source, i18n.t));

it('puts the subchapters after their chapter, with their address', () => {
  expect(chapters.slice(0, 6).map(({ path, depth }) => [path, depth])).toEqual([
    ['introduction', 0], ['unit-types', 0], ['unit-types/infantry', 1], ['unit-types/vehicles', 1],
    ['unit-types/towed-weapons', 1], ['unit-profile', 0],
  ]);
});

it('finds the previous and the next text', () => {
  expect(paths('introduction')).toEqual([undefined, 'unit-types']);
  expect(paths('unit-types/infantry')).toEqual(['unit-types', 'unit-types/vehicles']);
  expect(paths(chapters[chapters.length - 1]!.path)[1]).toBeUndefined();
  expect(paths('nothing')).toEqual([undefined, undefined]);
});

it('falls back to the language that each section has', () => {
  expect(articleEntries(wiki.articles, 'en')[0]?.file).toContain('/es/');
  const files = { en: '/en/a.adoc' };
  expect(chapterEntries([{ id: 'a', titleKey: 'a', files }], 'es')[0]?.file).toBe('/en/a.adoc');
});

it('takes the sections and subsections from the headings', () => {
  const found = sections('= Title\n:toc:\n\nIntro\n\n== link:/rules/a[One]\n\n=== Two & three\n\n==== Four\n\ntext');
  expect(found.map(({ title, level }) => [title, level])).toEqual([['One', 2], ['Two & three', 3]]);
  expect(found.every(({ id }) => id)).toBe(true);
  expect(sections('= Title\n\nOnly text')).toEqual([]);
});

it('numbers the sections as the article does, without its own list of contents', () => {
  const source = readFileSync('public/content/wiki/es/german-companies.adoc', 'utf8');
  expect(convertToHtml(source, i18n.t)).not.toContain('id="toc"');
  expect(sections(source)[0]?.title).toBe('1. Alcance');
  expect(sections(readFileSync('public/content/rules/en/unit-types.adoc', 'utf8')).length).toBeGreaterThan(5);
});

it('takes one entry of a text, without what is marked as TODO', () => {
  const html = convertToHtml(
    '= Title\n\n[#full]\n== Full X\n\nText.\n\nNOTE: A note.\n\n[#mixed]\n== Mixed\n\nDone.\n\nTODO: finish\n\nNOTE: TODO review\n\n[#empty]\n== Empty\n\nTODO\n',
    i18n.t,
  );
  expect(ruleOf(html, 'full')).toMatchObject({ title: 'Full X', html: expect.stringMatching(/Text\.[^]*A note\./) });
  expect(ruleOf(html, 'full')!.html).not.toContain('Full X');
  expect(ruleOf(html, 'mixed')!.html).toContain('Done.');
  expect(ruleOf(html, 'mixed')!.html).not.toMatch(/TODO|admonition/);
  expect(ruleOf(html, 'empty')).toEqual({ title: 'Empty', html: '' });
  expect(ruleOf(html, 'missing')).toBeUndefined();
});
