/**
 * UnitCard - displays a unit's portrait and key stats; clicking opens its full detail page.
 */
import { Box, Card, CardActionArea, CardContent, Chip, Tooltip, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { Unit } from '../../domain/types';
import { factionColor } from '../../utils/factionColors';
import { factionFlagUrl } from '../../utils/images';
import { photoCardSx } from '../common/photoCard';
import UnitImage from './UnitImage';

interface Props {
  unit: Unit;
  onClick: () => void;
}

export default function UnitCard({ unit, onClick }: Props) {
  const { t } = useTranslation();
  const flagUrl = factionFlagUrl(unit.faction);
  const factionLabel = t(`factions.${unit.faction}`, unit.faction);

  return (
    <Card sx={photoCardSx}>
      <CardActionArea
        onClick={onClick}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
      >
        <Box sx={{ position: 'relative', overflow: 'hidden' }}>
          <UnitImage unit={unit} sx={{ height: 180 }} />
          <Chip
            label={`${unit.cost} pts`}
            size="small"
            color="secondary"
            sx={{ position: 'absolute', top: 8, right: 8, fontWeight: 700 }}
          />
        </Box>
        <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1, p: 2, '&:last-child': { pb: 2 } }}>
          <Tooltip title={unit.name}>
            <Typography
              variant="h6"
              component="h3"
              sx={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {unit.name}
            </Typography>
          </Tooltip>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              component="img"
              src={flagUrl}
              alt=""
              aria-hidden="true"
              sx={{ height: 18, width: 'auto', borderRadius: 0.5, flexShrink: 0 }}
            />
            <Typography variant="body2" color="text.secondary" noWrap>
              {factionLabel}
            </Typography>
            <Box
              aria-hidden="true"
              sx={{
                ml: 'auto',
                width: 10,
                height: 10,
                borderRadius: '50%',
                bgcolor: factionColor(unit.faction),
                flexShrink: 0,
              }}
            />
          </Box>

          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', alignItems: 'center', mt: 'auto' }}>
            <Chip label={t(`units.types.${unit.type}`)} size="small" variant="outlined" />
            <Chip
              label={`${unit.from}–${unit.to}`}
              size="small"
              variant="outlined"
            />
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
