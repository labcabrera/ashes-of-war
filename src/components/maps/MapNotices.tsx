/**
 * MapNotices - maps that could not be read or saved, and what can be done about it.
 */
import { Alert, Button } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { useMaps } from '../../hooks/useMaps';
import ConfirmDialog from '../common/ConfirmDialog';

interface Props {
  maps: ReturnType<typeof useMaps>;
  onExport: () => void;
}

export default function MapNotices({ maps, onExport }: Props) {
  const { t } = useTranslation();
  const [discarding, setDiscarding] = useState(false);
  return (
    <>
      {(maps.isBlocked || maps.unreadableCount > 0) && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <>
              <Button color="inherit" size="small" onClick={maps.downloadUnreadable}>{t('maps.download')}</Button>
              <Button color="inherit" size="small" onClick={() => setDiscarding(true)}>{t('maps.discard')}</Button>
            </>
          }
        >
          {maps.isBlocked ? t('maps.unreadableStore') : t('maps.unreadableMaps', { count: maps.unreadableCount })}
        </Alert>
      )}
      {maps.saveFailed && (
        <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={onExport}>{t('maps.export')}</Button>}>
          {t('maps.saveFailed')}
        </Alert>
      )}
      {discarding && (
        <ConfirmDialog
          title={t('maps.discardTitle')}
          text={t('maps.discardText')}
          confirmLabel={t('maps.discard')}
          onConfirm={maps.discardUnreadable}
          onClose={() => setDiscarding(false)}
        />
      )}
    </>
  );
}
