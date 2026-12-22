/**
 * WikiPage displays the indexed collection of historical reference articles.
 */
import { Box, Card, CardActionArea, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import PageHeading from '../components/common/PageHeading';
import PageLink from '../components/common/PageLink';
import Photo from '../components/common/Photo';
import { photoCardSx, riseSx } from '../components/common/photoCard';
import { useJsonContent } from '../hooks/useContent';
import type { WikiIndex } from '../types/wiki';
import { WIKI_INDEX } from '../utils/content';

export default function WikiPage() {
  const { t } = useTranslation();
  const { data: index, failed } = useJsonContent<WikiIndex>(WIKI_INDEX);

  return (
    <Box>
      <PageHeading title={t('wiki.title')} intro={t('wiki.description')} />
      {!index && (
        <Typography color={failed ? 'error' : 'text.secondary'}>{t(failed ? 'common.error' : 'common.loading')}</Typography>
      )}
      <Box
        sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 2.5, maxWidth: 1240 }}
      >
        {index?.articles.map((article, position) => (
          <Box key={article.id} sx={riseSx(position)}>
            <Card sx={photoCardSx}>
              <CardActionArea component={PageLink} to={`/wiki/${article.id}`} sx={{ height: '100%', display: 'block' }}>
                <Box sx={{ overflow: 'hidden' }}>
                  <Photo src={article.imageUrl} sx={{ height: 170 }} />
                </Box>
                <Typography variant="h5" component="h2" sx={{ p: 2 }}>{t(article.titleKey)}</Typography>
              </CardActionArea>
            </Card>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
