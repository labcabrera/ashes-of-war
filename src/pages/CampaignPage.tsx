/**
 * CampaignPage — placeholder for the future campaign mode.
 */
import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { usePageTitle } from '../hooks/usePageTitle';
import MapArrows from '../components/common/MapArrows';

export default function CampaignPage() {
  const { t } = useTranslation();
  usePageTitle(t('campaign.title'));
  return (
    <Box sx={{ minHeight: '60vh', display: 'grid', placeContent: 'center', justifyItems: 'center', textAlign: 'center' }}>
      <MapArrows sx={{ width: 'min(80vw, 560px)', mb: 4 }} />
      <Typography variant="h1">{t('campaign.title')}</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, fontSize: '1.15rem' }}>{t('campaign.comingSoon')}</Typography>
    </Box>
  );
}
