/**
 * WeaponList - renders the weapon catalogue as selectable cards or a table.
 */
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import Photo from '../common/Photo';
import { photoCardSx } from '../common/photoCard';
import TravellingPhoto from '../common/TravellingPhoto';
import type { Weapon } from '../../domain/types';
import { factionFlagUrl, weaponFactionId, weaponImageUrl } from '../../utils/images';

interface Props {
  weapons: Weapon[];
  selectedId: string | null;
  viewMode: 'cards' | 'table';
  onSelect: (weapon: Weapon) => void;
}

export default function WeaponList({ weapons, selectedId, viewMode, onSelect }: Props) {
  const { t } = useTranslation();

  if (weapons.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ mt: 4, textAlign: 'center' }}>
        {t('weapons.noResults')}
      </Typography>
    );
  }

  if (viewMode === 'table') {
    return (
      <TableContainer component={Paper}>
        <Table size="small" aria-label={t('catalogue.tabs.weapons')}>
          <TableHead>
            <TableRow>
              <TableCell>{t('common.name')}</TableCell>
              <TableCell>{t('common.type')}</TableCell>
              <TableCell align="right">{t('weapons.profiles')}</TableCell>
              <TableCell>{t('weapons.range')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {weapons.map((weapon) => (
              <TableRow key={weapon.id} selected={selectedId === weapon.id}>
                <TableCell>
                  <Button
                    onClick={() => onSelect(weapon)}
                    aria-pressed={selectedId === weapon.id}
                    sx={{ justifyContent: 'flex-start', textTransform: 'none' }}
                  >
                    {weapon.name}
                  </Button>
                </TableCell>
                <TableCell>{t(`weapons.types.${weapon.type}`)}</TableCell>
                <TableCell align="right">{weapon.profiles.length}</TableCell>
                <TableCell>{weapon.profiles[0]?.rangeModifier}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    );
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
        gap: 2.5,
      }}
    >
      {weapons.map((weapon, index) => {
        const faction = weaponFactionId(weapon.id);
        const factionLabel = faction && t(`factions.${faction}`, faction);
        return (
          <TravellingPhoto key={weapon.id} index={index} to={`/weapons/${encodeURIComponent(weapon.id)}`}>
          <Card sx={photoCardSx}>
            <CardActionArea
              onClick={() => onSelect(weapon)}
              aria-pressed={selectedId === weapon.id}
              sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', height: '100%' }}
            >
              <Box sx={{ width: '100%', overflow: 'hidden' }}>
                <Photo src={weaponImageUrl(weapon.id)} faction={faction} sx={{ height: 150 }} />
              </Box>
              <CardContent sx={{ flex: 1, p: 2, '&:last-child': { pb: 2 } }}>
                <Typography variant="h6" component="h3" sx={{ mb: 1.5 }}>
                  {weapon.name}
                </Typography>
                <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', alignItems: 'center' }}>
                  {faction && (
                    <Box
                      component="img"
                      src={factionFlagUrl(faction)}
                      alt={factionLabel}
                      title={factionLabel}
                      sx={{ height: 20, width: 'auto', borderRadius: 0.5, flexShrink: 0 }}
                    />
                  )}
                  <Chip label={t(`weapons.types.${weapon.type}`)} size="small" color="secondary" />
                  <Chip
                    label={t('weapons.profileCount', { count: weapon.profiles.length })}
                    size="small"
                    variant="outlined"
                  />
                </Box>
              </CardContent>
            </CardActionArea>
          </Card>
          </TravellingPhoto>
        );
      })}
    </Box>
  );
}
