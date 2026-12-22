/**
 * useKeywordRules - entries of the Keywords chapter. The converter is only loaded the first time they are needed.
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { RulesIndex } from '../types/rules';
import type { TextRule } from '../utils/asciidoc';
import { chapterEntries, fileLanguage, loadContent, RULES_INDEX, type TextLanguage } from '../utils/content';

export const KEYWORDS_CHAPTER = 'keywords';

export interface KeywordRules {
  language: TextLanguage;
  /** The entry of a family of keywords, if the chapter has it. */
  find: (family: string) => TextRule | undefined;
}

export function useKeywordRules(): { rules?: KeywordRules; failed: boolean } {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? 'en';
  const [state, setState] = useState<{ rules?: KeywordRules; failed: boolean }>({ failed: false });

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<KeywordRules> => {
      const [{ convertToHtml, ruleOf }, index] = await Promise.all([import('../utils/asciidoc'), loadContent(RULES_INDEX)]);
      const { chapters } = JSON.parse(index) as RulesIndex;
      const file = chapterEntries(chapters, language).find(({ path }) => path === KEYWORDS_CHAPTER)?.file;
      if (!file) throw new Error('The rules have no chapter of keywords');
      const html = convertToHtml(await loadContent(file), t);
      return { language: fileLanguage(file), find: (family) => ruleOf(html, family) };
    };
    load().then(
      (rules) => !cancelled && setState({ rules, failed: false }),
      () => !cancelled && setState({ failed: true }),
    );
    return () => {
      cancelled = true;
    };
  }, [language, t]);

  return state;
}
