/**
 * RulesContent - renders AsciiDoc rules chapters using the official Asciidoctor.js library.
 */
import { useMemo } from 'react';
import {
  Box,
  CircularProgress,
  Link,
  Paper,
  Typography,
} from '@mui/material';
import LanguageNotice from '../common/LanguageNotice';
import PageLink from '../common/PageLink';
import { useTranslation } from 'react-i18next';
import { RulesChapter } from '../../types/rules';
import { convertToHtml, asciidocSx } from '../../utils/asciidoc';
import { chapterFile, fileLanguage } from '../../utils/content';
import { useContent } from '../../hooks/useContent';
import { usePageTitle } from '../../hooks/usePageTitle';
import { useRouterLinks } from '../../hooks/useRouterLinks';
import { useSectionInView } from '../../hooks/useSectionInView';

interface Props {
  chapter: RulesChapter;
  basePath: string;
}

export default function RulesContent({ chapter, basePath }: Props) {
  const { i18n, t } = useTranslation();
  const contentRef = useRouterLinks();

  const file = chapterFile(chapter, i18n.resolvedLanguage ?? 'en');
  const { content = file ? undefined : '', failed } = useContent(file);
  const html = useMemo(() => (content ? convertToHtml(content, t) : ''), [content, t]);
  useSectionInView(html);
  usePageTitle(t(chapter.titleKey));

  if (failed) {
    return (
      <Typography color="error" sx={{ m: 2 }}>
        {t('common.error')}
      </Typography>
    );
  }

  if (content === undefined) return <CircularProgress sx={{ m: 4 }} />;

  return (
    <Paper sx={{ maxWidth: 1100, px: { xs: 2, md: 4 }, py: { xs: 2.5, md: 4 } }}>
      {file && <LanguageNotice language={fileLanguage(file)} />}
      <Box ref={contentRef} lang={file && fileLanguage(file)} sx={asciidocSx} dangerouslySetInnerHTML={{ __html: html }} />
      {chapter.children && chapter.children.length > 0 && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            {t('rules.subchapters')}
          </Typography>
          <Box component="ul" sx={{ pl: 3, mb: 0 }}>
            {chapter.children.map((child) => (
              <Typography key={child.id} component="li" variant="body1" sx={{ mb: 0.75 }}>
                <Link component={PageLink} to={`/rules/${basePath}/${child.id}`}>
                  {t(child.titleKey)}
                </Link>
              </Typography>
            ))}
          </Box>
        </Box>
      )}
    </Paper>
  );
}
