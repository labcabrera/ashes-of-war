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

/** A chapter of the rules or an article of the wiki, as the reading view needs it. */
export interface TextEntry {
  /** Last part of its address, with the one of its chapter when it is a subchapter. */
  path: string;
  titleKey: string;
  /** 0 for chapters and articles, 1 for subchapters. */
  depth: number;
  file?: string;
}

/** Chapters in reading order, each one followed by its subchapters. Without a Spanish file they fall back to `en`. */
export const chapterEntries = (chapters: RulesChapter[], language: string, parent?: TextEntry): TextEntry[] =>
  chapters.flatMap(({ id, titleKey, files, children = [] }) => {
    const entry = {
      path: parent ? `${parent.path}/${id}` : id,
      titleKey,
      depth: parent ? parent.depth + 1 : 0,
      file: language === 'es' && files?.es ? files.es : files?.en,
    };
    return [entry, ...chapterEntries(children, language, entry)];
  });

/** Articles without an English file fall back to `es`. */
export const articleEntries = (articles: WikiArticle[], language: string): TextEntry[] =>
  articles.map(({ id, titleKey, files }) => ({
    path: id,
    titleKey,
    depth: 0,
    file: language === 'en' && files.en ? files.en : files.es,
  }));

/** The texts before and after one, in reading order. */
export function neighbours(entries: TextEntry[], path: string): { previous?: TextEntry; next?: TextEntry } {
  const index = entries.findIndex((entry) => entry.path === path);
  return index < 0 ? {} : { previous: entries[index - 1], next: entries[index + 1] };
}

export type TextLanguage = 'en' | 'es';
/** Language of a text, which is not always the one of the user. Its folder says so. */
export const fileLanguage = (file: string): TextLanguage => (file.includes('/es/') ? 'es' : 'en');

/** Load what a page needs before opening it. If something fails, the page itself says so. */
export async function preloadChapter(path: string, language: string) {
  const { chapters } = JSON.parse(await loadContent(RULES_INDEX)) as RulesIndex;
  await preloadText(chapterEntries(chapters, language), path);
}

export async function preloadArticle(id: string | undefined, language: string) {
  const { articles } = JSON.parse(await loadContent(WIKI_INDEX)) as WikiIndex;
  await preloadText(articleEntries(articles, language), id);
}

async function preloadText(entries: TextEntry[], path: string | undefined) {
  const file = entries.find((entry) => entry.path === path)?.file;
  if (file) await loadContent(file);
}
