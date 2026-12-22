/**
 * RulesChapterPage — renders a specific rules chapter by its ID.
 * Loads the rules index to resolve the chapter file path.
 */
import { Box, Typography, Paper, useMediaQuery, useTheme } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import RulesChapterList from '../components/rules/RulesChapterList';
import RulesContent from '../components/rules/RulesContent';
import { useJsonContent } from '../hooks/useContent';
import type { RulesIndex } from '../types/rules';
import { findChapter, RULES_INDEX } from '../utils/content';

export default function RulesChapterPage() {
  const { chapterId, subchapterId } = useParams<{ chapterId: string; subchapterId?: string }>();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const { data: index } = useJsonContent<RulesIndex>(RULES_INDEX);
  const path = [chapterId, subchapterId].filter((id) => id !== undefined);
  const selectedPath = path.join('/');
  const chapter = index && findChapter(index.chapters, path);

  const handleSelect = (path: string) => {
    navigate(`/rules/${path}`, { viewTransition: true });
  };

  const sidebar = index ? (
    <RulesChapterList
      chapters={index.chapters}
      selectedId={selectedPath || null}
      onSelect={handleSelect}
    />
  ) : null;

  return (
    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}>
      {isDesktop ? (
        <Paper
          sx={{
            width: 280,
            flexShrink: 0,
            alignSelf: 'flex-start',
            position: 'sticky',
            top: 82,
            maxHeight: 'calc(100vh - 98px)',
            overflow: 'auto',
            borderRadius: 0.75,
          }}
        >
          {sidebar}
        </Paper>
      ) : (
        <Paper sx={{ p: 1, position: 'sticky', top: 58, zIndex: 1, borderRadius: 0.75 }}>
          {index ? (
            <RulesChapterList
              chapters={index.chapters}
              selectedId={selectedPath || null}
              onSelect={handleSelect}
              variant="rail"
            />
          ) : null}
        </Paper>
      )}

      <Box sx={{ flex: 1, minWidth: 0 }}>
        {chapter ? (
          <RulesContent chapter={chapter} basePath={selectedPath} />
        ) : (
          <Typography sx={{ mt: 4 }} color="text.secondary">
            {chapterId ? t('common.error') : t('rules.selectChapter')}
          </Typography>
        )}
      </Box>
    </Box>
  );
}
