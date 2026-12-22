/**
 * MapLegend - kinds of terrain of a map and their effects.
 */
import { Box, Typography } from '@mui/material';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { terrainRules } from '../../data/maps';
import { effectsOf, OPEN_GROUND } from '../../domain/map/geometry';
import {
  LINE_KINDS,
  TERRAIN_KINDS,
  type BattleMap,
  type LineKind,
  type MapElement,
  type TerrainEffects,
  type TerrainKind,
} from '../../domain/map/types';
import { namesOf } from '../../utils/mapDrawing';
import ElementShape, { TerrainPatterns } from './ElementShape';

const sample = (kind: TerrainKind): MapElement =>
  (LINE_KINDS as readonly string[]).includes(kind)
    ? { id: kind, kind: kind as LineKind, width: 3, points: [{ x: 1, y: 3 }, { x: 8, y: 3 }] }
    : { id: kind, kind: kind as Exclude<TerrainKind, LineKind>, x: 4.5, y: 3, width: 7, height: kind === 'wall' ? 1.2 : 4, angle: 0 };

export function TerrainSample({ kind }: { kind: TerrainKind }) {
  const id = useId().replace(/[^\w-]/g, '');
  return (
    <Box component="svg" viewBox="0 0 9 6" aria-hidden sx={{ width: 42, height: 28, flexShrink: 0 }}>
      <defs><TerrainPatterns id={id} /></defs>
      <ElementShape element={sample(kind)} id={id} />
    </Box>
  );
}

export default function MapLegend({ map }: { map: Pick<BattleMap, 'elements'> }) {
  const { t } = useTranslation();
  const names = namesOf(map.elements, t);
  const describe = ({ movement, cover, blocksSight }: TerrainEffects) =>
    [t(`maps.movement.${movement}`), t(`maps.cover.${cover}`), t(`maps.sight.${blocksSight}`)].join(' · ');
  const row = (key: string, name: string, effects: TerrainEffects, kind?: TerrainKind) => (
    <Box key={key} component="li" sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
      {kind ? <TerrainSample kind={kind} /> : <Box sx={{ width: 42, flexShrink: 0 }} />}
      <Box>
        <Typography sx={{ fontWeight: 600, lineHeight: 1.3 }}>{name}</Typography>
        <Typography variant="body2" color="text.secondary">{describe(effects)}</Typography>
      </Box>
    </Box>
  );
  const list = {
    display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 270px), 1fr))', gap: 1.5, p: 0, m: 0, listStyle: 'none',
  } as const;
  const changed = map.elements.filter(({ effects }) => effects);
  return (
    <>
      <Box component="ul" sx={list}>
        {TERRAIN_KINDS.filter((kind) => map.elements.some((element) => element.kind === kind)).map((kind) =>
          row(kind, t(`maps.kinds.${kind}`), terrainRules[kind], kind))}
        {row('open', t('maps.openGround'), OPEN_GROUND)}
      </Box>
      {changed.length > 0 && (
        <>
          <Typography variant="h6" component="h3" sx={{ mt: 2.5, mb: 1 }}>{t('maps.ownEffects')}</Typography>
          <Box component="ul" sx={list}>
            {changed.map((element) => row(element.id, names.get(element.id)!, effectsOf(element, terrainRules), element.kind))}
          </Box>
        </>
      )}
      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>{t('maps.scale')}</Typography>
    </>
  );
}
