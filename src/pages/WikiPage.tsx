/**
 * WikiPage displays the indexed collection of historical reference articles.
 */
import { Box, Paper, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import PageHeading from '../components/common/PageHeading';
import WikiArticleList from '../components/wiki/WikiArticleList';
import { useJsonContent } from '../hooks/useContent';
import type { WikiIndex } from '../types/wiki';
import { WIKI_INDEX } from '../utils/content';

export default function WikiPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: index, failed: error } = useJsonContent<WikiIndex>(WIKI_INDEX);

  return (
    <Box>
      <PageHeading title={t('wiki.title')} intro={t('wiki.description')} />
      <Paper sx={{ maxWidth: 460, overflow: 'hidden' }}>
        {index ? (
          <WikiArticleList
            articles={index.articles}
            selectedId={null}
            onSelect={(id) => navigate(`/wiki/${id}`, { viewTransition: true })}
          />
        ) : (
          <Typography sx={{ p: 2 }} color={error ? 'error' : 'text.secondary'}>
            {t(error ? 'common.error' : 'common.loading')}
          </Typography>
        )}
      </Paper>
    </Box>
  );
}
