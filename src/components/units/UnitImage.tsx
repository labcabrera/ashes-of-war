/**
 * UnitImage - photograph of a unit in the aged tone of the catalogue, or its flag if there is none.
 * It is decorative: the name of the unit is always next to it.
 */
import { Box, type SxProps } from '@mui/material';
import { useState } from 'react';
import type { Unit } from '../../domain/types';
import { factionFlagUrl, unitImageUrl } from '../../utils/images';

export default function UnitImage({ unit, sx }: { unit: Unit; sx?: SxProps }) {
  // Remembers which image failed, so that another unit in the same place gets its own chance.
  const [failed, setFailed] = useState<string>();
  const photo = unit.imageUrl ?? unitImageUrl(unit.faction, unit.id);
  const isFlag = failed === photo;

  return (
    <Box
      component="img"
      src={isFlag ? factionFlagUrl(unit.faction) : photo}
      alt=""
      loading="lazy"
      onError={() => setFailed(photo)}
      sx={{
        display: 'block',
        width: '100%',
        bgcolor: 'background.default',
        ...(isFlag
          ? { objectFit: 'contain', p: 1 }
          : { objectFit: 'cover', objectPosition: 'center 40%', filter: 'sepia(0.45) saturate(0.85) contrast(1.05) brightness(0.92)' }),
        ...(sx as object),
      }}
    />
  );
}
