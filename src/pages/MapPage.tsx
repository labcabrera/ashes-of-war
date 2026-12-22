/**
 * MapPage - a map: ready-made ones can only be viewed, and those of the user are edited on large screens.
 */
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MapIcon from '@mui/icons-material/Map';
import { Alert, Box, Button, Paper, useMediaQuery } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import ConfirmDialog from '../components/common/ConfirmDialog';
import PageHeading from '../components/common/PageHeading';
import PageLink from '../components/common/PageLink';
import Section from '../components/common/Section';
import MapDrawing from '../components/maps/MapDrawing';
import MapEditor from '../components/maps/MapEditor';
import MapLegend from '../components/maps/MapLegend';
import MapNotices from '../components/maps/MapNotices';
import ZoomFrame, { ZoomButtons } from '../components/maps/ZoomFrame';
import { presetMaps } from '../data/maps';
import { copyMap } from '../domain/map/edit';
import { startHistory, type History } from '../domain/map/history';
import type { BattleMap } from '../domain/map/types';
import { useMaps } from '../hooks/useMaps';

export default function MapPage() {
  const { mapId } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isLarge = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const maps = useMaps();
  /** What is being edited. It stays when a narrow window hides the editor for a while. */
  const [edited, setEdited] = useState<History<BattleMap>>();
  const [zoom, setZoom] = useState(1);
  const [isDeleting, setIsDeleting] = useState(false);

  const own = maps.maps.find(({ id }) => id === mapId);
  const map = own ?? presetMaps.find(({ id }) => id === mapId);
  const back = <Button component={PageLink} to="/maps" startIcon={<ArrowBackIcon />} sx={{ mb: 1 }}>{t('maps.back')}</Button>;
  if (!map) {
    return (
      <Box>
        {back}
        <MapNotices maps={maps} onExport={maps.exportAll} />
        <PageHeading title={t('maps.notFound')} intro={t('maps.notFoundHint')} />
      </Box>
    );
  }

  const name = own?.name ?? t(`maps.presets.${map.id}.name`);
  const copy = () => {
    const added = copyMap(map, t('maps.copyName', { name }));
    // Another page would not find it if it could not be saved.
    if (maps.addMap(added)) navigate(`/maps/${added.id}`, { viewTransition: true });
  };

  return (
    <Box>
      {back}
      <PageHeading
        title={name}
        intro={own ? t('maps.size', { width: map.width, height: map.height }) : t(`maps.presets.${map.id}.description`)}
      >
        {!maps.isBlocked && (
          <Button variant={own ? 'outlined' : 'contained'} onClick={copy}>{t(own || !isLarge ? 'maps.copy' : 'maps.copyToEdit')}</Button>
        )}
        {own && (
          <>
            <Button variant="outlined" onClick={() => maps.exportMap(own)}>{t('maps.export')}</Button>
            <Button variant="outlined" color="error" onClick={() => setIsDeleting(true)}>{t('maps.delete')}</Button>
          </>
        )}
      </PageHeading>
      <MapNotices maps={maps} onExport={maps.exportAll} />

      {own && isLarge ? (
        <MapEditor
          key={own.id}
          start={edited?.present.id === own.id ? edited : startHistory(own)}
          onChange={(history) => {
            setEdited(history);
            maps.saveMap(history.present);
          }}
        />
      ) : (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>{t(own ? 'maps.smallScreen' : 'maps.readOnly')}</Alert>
          <Paper sx={{ p: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}><ZoomButtons zoom={zoom} onChange={setZoom} /></Box>
            <ZoomFrame zoom={zoom} ratio={map.width / map.height} label={t('maps.editor.canvas')}>
              <MapDrawing map={map} label={name} />
            </ZoomFrame>
          </Paper>
        </>
      )}
      <Box sx={{ mt: 2 }}>
        <Section title={t('maps.legend')} icon={MapIcon}><MapLegend map={map} /></Section>
      </Box>
      {isDeleting && own && (
        <ConfirmDialog
          title={t('maps.deleteTitle')}
          text={t('maps.deleteText', { name })}
          confirmLabel={t('maps.delete')}
          onConfirm={() => {
            maps.deleteMap(own.id);
            navigate('/maps', { viewTransition: true });
          }}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </Box>
  );
}
