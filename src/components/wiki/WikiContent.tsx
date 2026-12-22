/**
 * WikiContent loads and renders AsciiDoc wiki articles using the official
 * Asciidoctor.js library.
 */
import { useMemo } from 'react';
import { Box, CircularProgress, Paper, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { WikiArticle } from '../../types/wiki';
import { convertToHtml, asciidocSx } from '../../utils/asciidoc';
import LanguageNotice from '../common/LanguageNotice';
import { articleFile, fileLanguage } from '../../utils/content';
import { useContent } from '../../hooks/useContent';
import { usePageTitle } from '../../hooks/usePageTitle';
import { useRouterLinks } from '../../hooks/useRouterLinks';
import { useSectionInView } from '../../hooks/useSectionInView';

interface Props {
  article: WikiArticle;
}

export default function WikiContent({ article }: Props) {
  const { i18n, t } = useTranslation();
  const contentRef = useRouterLinks();
  const file = articleFile(article, i18n.resolvedLanguage ?? 'es');
  const { content, failed } = useContent(file);
  const html = useMemo(() => (content ? convertToHtml(content, t) : ''), [content, t]);
  useSectionInView(html);
  usePageTitle(t(article.titleKey));

  if (failed) {
    return <Typography color="error" sx={{ m: 2 }}>{t('common.error')}</Typography>;
  }
  if (content === undefined) return <CircularProgress sx={{ m: 4 }} />;

  return (
    <Paper component="article" sx={{ maxWidth: 1000, px: { xs: 2, md: 4 }, py: { xs: 2.5, md: 4 } }}>
      <LanguageNotice language={fileLanguage(file)} />
      <Box ref={contentRef} lang={fileLanguage(file)} sx={asciidocSx} dangerouslySetInnerHTML={{ __html: html }} />
    </Paper>
  );
}
