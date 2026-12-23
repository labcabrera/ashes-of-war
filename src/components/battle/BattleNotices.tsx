/**
 * BattleNotices - battles that could not be read or saved, and what can be done about it.
 */
import { Alert, Button } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { useBattles } from '../../hooks/useBattles';
import ConfirmDialog from '../common/ConfirmDialog';

export default function BattleNotices({ battles }: { battles: ReturnType<typeof useBattles> }) {
  const { t } = useTranslation();
  const [discarding, setDiscarding] = useState(false);
  return (
    <>
      {(battles.isBlocked || battles.unreadableCount > 0) && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <>
              <Button color="inherit" size="small" onClick={battles.downloadUnreadable}>{t('battle.download')}</Button>
              <Button color="inherit" size="small" onClick={() => setDiscarding(true)}>{t('battle.discard')}</Button>
            </>
          }
        >
          {battles.isBlocked ? t('battle.unreadableStore') : t('battle.unreadable', { count: battles.unreadableCount })}
        </Alert>
      )}
      {battles.saveFailed && <Alert severity="error" sx={{ mb: 2 }}>{t('battle.saveFailed')}</Alert>}
      {discarding && (
        <ConfirmDialog
          title={t('battle.discardTitle')}
          text={t('battle.discardText')}
          confirmLabel={t('battle.discard')}
          onConfirm={battles.discardUnreadable}
          onClose={() => setDiscarding(false)}
        />
      )}
    </>
  );
}
