/**
 * MapCard - a map in the list, which opens it.
 */
import { Box, Card, CardActionArea, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { PresetMap } from '../../data/maps';
import PageLink from '../common/PageLink';
import { photoCardSx } from '../common/photoCard';
import MapDrawing from './MapDrawing';

interface Props {
  map: PresetMap;
  name: string;
  text?: string;
  /** Buttons below the map. */
  actions: ReactNode;
}

export default function MapCard({ map, name, text, actions }: Props) {
  const { t } = useTranslation();
  return (
    <Card component="article" aria-label={name} sx={{ ...photoCardSx, display: 'flex', flexDirection: 'column' }}>
      <CardActionArea component={PageLink} to={`/maps/${encodeURIComponent(map.id)}`} sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' }}>
        <Box sx={{ bgcolor: 'background.default', p: 1, '& svg': { display: 'block', width: '100%', height: 210 } }}>
          <MapDrawing map={map} />
        </Box>
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography variant="h5" component="h3" sx={{ overflowWrap: 'anywhere' }}>{name}</Typography>
          <Typography variant="body2" color="text.secondary">{t('maps.size', { width: map.width, height: map.height })}</Typography>
          {text && <Typography sx={{ mt: 1 }}>{text}</Typography>}
        </Box>
      </CardActionArea>
      <Box sx={{ px: 1, pb: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>{actions}</Box>
    </Card>
  );
}
