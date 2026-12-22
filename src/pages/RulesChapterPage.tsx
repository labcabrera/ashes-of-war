/**
 * RulesChapterPage - a chapter or subchapter of the rules.
 */
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import ReadingView from '../components/reading/ReadingView';
import { useJsonContent } from '../hooks/useContent';
import type { RulesIndex } from '../types/rules';
import { chapterEntries, RULES_INDEX } from '../utils/content';

export default function RulesChapterPage() {
  const { chapterId, subchapterId } = useParams();
  const { t, i18n } = useTranslation();
  const { data: index, failed } = useJsonContent<RulesIndex>(RULES_INDEX);
  const language = i18n.resolvedLanguage ?? 'en';
  const entries = useMemo(() => index && chapterEntries(index.chapters, language), [index, language]);
  const current = [chapterId, subchapterId].filter(Boolean).join('/');
  return <ReadingView entries={entries} failed={failed} base="/rules" current={current} label={t('rules.chapters')} />;
}
