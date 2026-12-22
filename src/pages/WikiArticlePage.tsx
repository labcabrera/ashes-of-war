/**
 * WikiArticlePage - an article of the wiki.
 */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import ReadingView from '../components/reading/ReadingView';
import { useJsonContent } from '../hooks/useContent';
import type { WikiIndex } from '../types/wiki';
import { articleEntries, WIKI_INDEX } from '../utils/content';

export default function WikiArticlePage() {
  const { articleId = '' } = useParams();
  const { t, i18n } = useTranslation();
  const { data: index, failed } = useJsonContent<WikiIndex>(WIKI_INDEX);
  const language = i18n.resolvedLanguage ?? 'en';
  const entries = useMemo(() => index && articleEntries(index.articles, language), [index, language]);
  return <ReadingView entries={entries} failed={failed} base="/wiki" current={articleId} label={t('wiki.articles')} />;
}
