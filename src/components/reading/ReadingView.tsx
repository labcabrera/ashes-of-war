/**
 * ReadingView - a text of the rules or the wiki, with the list of texts and its sections at hand. They are at its
 * sides on wide screens, and in a bar at the top on the others.
 */
import { Box, CircularProgress, Link, Paper, Typography, useMediaQuery } from '@mui/material';
import { useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useContent } from '../../hooks/useContent';
import { useCurrentSection } from '../../hooks/useCurrentSection';
import { usePageTitle } from '../../hooks/usePageTitle';
import { useRouterLinks } from '../../hooks/useRouterLinks';
import { useSectionInView } from '../../hooks/useSectionInView';
import { convertToHtml, sectionsOf } from '../../utils/asciidoc';
import { asciidocSx } from '../../utils/asciidocStyles';
import { fileLanguage, type TextEntry } from '../../utils/content';
import LanguageNotice from '../common/LanguageNotice';
import PageHeading from '../common/PageHeading';
import PageLink from '../common/PageLink';
import NeighbourLinks from './NeighbourLinks';
import ReadingBar from './ReadingBar';
import SectionList from './SectionList';
import TextList from './TextList';

interface Props {
  /** Every text of the section, in reading order. Undefined while the index loads. */
  entries?: TextEntry[];
  /** The index could not be loaded. */
  failed: boolean;
  /** Address of the section of the application, without the final slash. */
  base: string;
  /** Path of the text to show. */
  current: string;
  /** Name of the list of texts. */
  label: string;
}

/** One of the columns at the sides, which stays while the text moves. */
const Side = ({ title, children }: { title: string; children: ReactNode }) => (
  <Paper sx={{ position: 'sticky', top: 82, maxHeight: 'calc(100vh - 98px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
    <Typography variant="overline" sx={{ px: 2, pt: 1.4, pb: 0.8, color: 'secondary.light', borderBottom: 1, borderColor: 'divider' }}>
      {title}
    </Typography>
    {children}
  </Paper>
);

export default function ReadingView({ entries, failed, base, current, label }: Props) {
  const { t } = useTranslation();
  const isWide = useMediaQuery((theme) => theme.breakpoints.up('lg'));
  const contentRef = useRouterLinks();

  const entry = entries?.find(({ path }) => path === current);
  const file = entry?.file;
  const { content, failed: textFailed } = useContent(file);
  const html = useMemo(() => (content ? convertToHtml(content, t) : ''), [content, t]);
  // A single section needs no list.
  const sections = useMemo(() => {
    const all = sectionsOf(html);
    return all.length > 1 ? all : [];
  }, [html]);
  const currentSection = useCurrentSection(sections);
  useSectionInView(html);
  usePageTitle(entry && t(entry.titleKey));

  if (failed) return <Typography color="error" sx={{ m: 2 }}>{t('common.error')}</Typography>;
  if (!entries) return <CircularProgress sx={{ m: 4 }} />;

  const language = file ? fileLanguage(file) : 'en';
  const children = entries.filter(({ path }) => path.startsWith(`${current}/`));

  const text = () => {
    if (!entry) {
      return (
        <Paper sx={{ px: { xs: 2, md: 4 }, py: { xs: 2.5, md: 4 } }}>
          <PageHeading title={t('reading.notFound')} intro={t('reading.notFoundHint')} />
        </Paper>
      );
    }
    if (textFailed) return <Typography color="error" sx={{ m: 2 }}>{t('common.error')}</Typography>;
    if (file && content === undefined) return <CircularProgress sx={{ m: 4 }} />;
    return (
      <>
        <Paper component="article" sx={{ px: { xs: 2, md: 4 }, py: { xs: 2.5, md: 4 } }}>
          {file && <LanguageNotice language={language} />}
          <Box ref={contentRef} lang={language} sx={asciidocSx} dangerouslySetInnerHTML={{ __html: html }} />
          {children.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" component="h2" gutterBottom>{t('rules.subchapters')}</Typography>
              <Box component="ul" sx={{ pl: 3, mb: 0 }}>
                {children.map(({ path, titleKey }) => (
                  <Typography key={path} component="li" sx={{ mb: 0.75 }}>
                    <Link component={PageLink} to={`${base}/${path}`}>{t(titleKey)}</Link>
                  </Typography>
                ))}
              </Box>
            </Box>
          )}
        </Paper>
        <NeighbourLinks entries={entries} base={base} current={current} />
      </>
    );
  };

  if (!isWide) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, maxWidth: 780, mx: 'auto' }}>
        <ReadingBar
          entries={entries}
          base={base}
          current={current}
          label={label}
          sections={sections}
          currentSection={currentSection}
          language={language}
        />
        <Box sx={{ minWidth: 0 }}>{text()}</Box>
      </Box>
    );
  }
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: `260px minmax(0, 780px)${sections.length > 0 ? ' 220px' : ''}`,
        gap: 2,
        alignItems: 'start',
      }}
    >
      <Side title={label}><TextList entries={entries} base={base} current={current} label={label} /></Side>
      <Box sx={{ minWidth: 0 }}>{text()}</Box>
      {sections.length > 0 && (
        <Side title={t('reading.sections')}>
          <SectionList sections={sections} current={currentSection} language={language} />
        </Side>
      )}
    </Box>
  );
}
