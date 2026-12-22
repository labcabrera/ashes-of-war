/**
 * Texts of public/content. Each one is kept after its first request, so that going back to a page
 * shows it at once and in the same position.
 */
import type { RulesChapter, RulesIndex } from '../types/rules';
import type { WikiArticle, WikiIndex } from '../types/wiki';

export const RULES_INDEX = '/content/rules/index.json';
export const WIKI_INDEX = '/content/wiki/index.json';

const loaded = new Map<string, string>();

export const loadedContent = (url: string) => loaded.get(url);

export async function loadContent(url: string): Promise<string> {
  const known = loaded.get(url);
  if (known !== undefined) return known;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const text = await response.text();
  loaded.set(url, text);
  return text;
}

export function findChapter(chapters: RulesChapter[], [id, ...rest]: string[]): RulesChapter | undefined {
  const chapter = chapters.find((candidate) => candidate.id === id);
  return chapter && rest.length > 0 ? findChapter(chapter.children ?? [], rest) : chapter;
}

/** Rules without a Spanish file fall back to `en`; the wiki falls back to `es`. */
export const chapterFile = ({ files }: RulesChapter, language: string) =>
  language === 'es' && files?.es ? files.es : files?.en;
export const articleFile = ({ files }: WikiArticle, language: string) =>
  language === 'en' && files.en ? files.en : files.es;

export type TextLanguage = 'en' | 'es';
/** Language of a text, which is not always the one of the user. Its folder says so. */
export const fileLanguage = (file: string): TextLanguage => (file.includes('/es/') ? 'es' : 'en');

/** Load what a page needs before opening it. If something fails, the page itself says so. */
export async function preloadChapter(path: string[], language: string) {
  const { chapters } = JSON.parse(await loadContent(RULES_INDEX)) as RulesIndex;
  const chapter = findChapter(chapters, path);
  const file = chapter && chapterFile(chapter, language);
  if (file) await loadContent(file);
}

export async function preloadArticle(id: string | undefined, language: string) {
  const { articles } = JSON.parse(await loadContent(WIKI_INDEX)) as WikiIndex;
  const article = articles.find((candidate) => candidate.id === id);
  if (article) await loadContent(articleFile(article, language));
}
