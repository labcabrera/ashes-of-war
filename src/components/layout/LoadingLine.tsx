/**
 * LoadingLine - thin line under the header while the next page loads. It waits a moment, so that
 * quick changes do not make it blink.
 */
import { Box, LinearProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';

export default function LoadingLine() {
  const { t } = useTranslation();
  return (
    <Box
      sx={{
        position: 'fixed', top: { xs: 58, sm: 64 }, left: 0, right: 0, zIndex: 'appBar',
        '@keyframes appear': { from: { opacity: 0 } },
        animation: 'appear 0.1s 0.2s backwards',
      }}
    >
      <LinearProgress aria-label={t('common.loading')} sx={{ height: 3 }} />
    </Box>
  );
}
