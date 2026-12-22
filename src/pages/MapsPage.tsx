/**
 * MapsPage - ready-made maps and those of the user.
 */
import AddIcon from '@mui/icons-material/Add';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import { Alert, Box, Button, Snackbar, Typography, useMediaQuery } from '@mui/material';
import { useState, type ChangeEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/common/ConfirmDialog';
import PageHeading from '../components/common/PageHeading';
import MapCard from '../components/maps/MapCard';
import MapNotices from '../components/maps/MapNotices';
import NewMapDialog from '../components/maps/NewMapDialog';
import { presetMaps, type PresetMap } from '../data/maps';
import { copyMap } from '../domain/map/edit';
import type { BattleMap } from '../domain/map/types';
import { useMaps } from '../hooks/useMaps';

type Message = { severity: 'success' | 'warning' | 'error'; key: string; count?: number };

const Grid = ({ children }: { children: ReactNode }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 2.5, mb: 4 }}>{children}</Box>
);

export default function MapsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const canEdit = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const maps = useMaps();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<BattleMap>();
  const [message, setMessage] = useState<Message>();

  const add = (map: BattleMap) => {
    setCreating(false);
    // Another page would not find it if it could not be saved.
    if (maps.addMap(map)) navigate(`/maps/${map.id}`, { viewTransition: true });
  };
  const copy = (map: PresetMap, name: string) => add(copyMap(map, t('maps.copyName', { name })));

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const { imported, rejected } = await maps.importFile(file);
      setMessage(
        rejected > 0
          ? { severity: 'warning', key: 'maps.importPartial', count: rejected }
          : { severity: 'success', key: 'maps.importSuccess', count: imported.length },
      );
    } catch {
      setMessage({ severity: 'error', key: 'maps.importError' });
    }
    input.value = '';
  }

  return (
    <Box sx={{ maxWidth: 1360 }}>
      <PageHeading title={t('maps.title')} intro={t('maps.intro')}>
        {!maps.isBlocked && (
          <>
            {canEdit && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>{t('maps.new')}</Button>}
            <Button variant="outlined" component="label" startIcon={<FileUploadIcon />}>
              {t('maps.import')}
              <input hidden type="file" accept=".json,application/json" aria-label={t('maps.import')} onChange={handleImport} />
            </Button>
            <Button variant="outlined" startIcon={<FileDownloadIcon />} disabled={maps.maps.length === 0} onClick={maps.exportAll}>
              {t('maps.exportAll')}
            </Button>
          </>
        )}
      </PageHeading>
      <MapNotices maps={maps} onExport={maps.exportAll} />

      <Typography variant="h2" sx={{ mb: 2 }}>{t('maps.own')}</Typography>
      {maps.maps.length === 0 && <Typography color="text.secondary" sx={{ mb: 4 }}>{t('maps.empty')}</Typography>}
      <Grid>
        {maps.maps.map((map) => (
          <MapCard
            key={map.id}
            map={map}
            name={map.name}
            actions={
              <>
                <Button size="small" onClick={() => copy(map, map.name)}>{t('maps.copy')}</Button>
                <Button size="small" onClick={() => maps.exportMap(map)}>{t('maps.export')}</Button>
                <Button size="small" color="error" onClick={() => setDeleting(map)}>{t('maps.delete')}</Button>
              </>
            }
          />
        ))}
      </Grid>

      <Typography variant="h2" sx={{ mb: 2 }}>{t('maps.ready')}</Typography>
      <Grid>
        {presetMaps.map((map) => {
          const name = t(`maps.presets.${map.id}.name`);
          return (
            <MapCard
              key={map.id}
              map={map}
              name={name}
              text={t(`maps.presets.${map.id}.description`)}
              actions={!maps.isBlocked && <Button size="small" onClick={() => copy(map, name)}>{t('maps.copy')}</Button>}
            />
          );
        })}
      </Grid>

      {creating && <NewMapDialog onCreate={add} onClose={() => setCreating(false)} />}
      {deleting && (
        <ConfirmDialog
          title={t('maps.deleteTitle')}
          text={t('maps.deleteText', { name: deleting.name })}
          confirmLabel={t('maps.delete')}
          onConfirm={() => maps.deleteMap(deleting.id)}
          onClose={() => setDeleting(undefined)}
        />
      )}
      <Snackbar open={message !== undefined} autoHideDuration={6000} onClose={() => setMessage(undefined)}>
        {message && <Alert severity={message.severity} onClose={() => setMessage(undefined)}>{t(message.key, { count: message.count })}</Alert>}
      </Snackbar>
    </Box>
  );
}
