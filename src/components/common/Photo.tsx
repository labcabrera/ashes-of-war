/**
 * Photo - period photograph, or the emblem of the faction if there is none. It is decorative: the
 * name of what it shows is always next to it.
 */
import { Box, type SxProps } from '@mui/material';
import { useState } from 'react';
import type { FactionId } from '../../domain/types';
import { factionFlagUrl } from '../../utils/images';

interface Props {
  src?: string;
  faction?: FactionId;
  /** Shows the whole photograph without enlarging it, since many are small. */
  whole?: boolean;
  sx?: SxProps;
}

export default function Photo({ src, faction, whole = false, sx }: Props) {
  // Remembers which image failed, so that another one in the same place gets its own chance.
  const [failed, setFailed] = useState<string>();
  const isEmblem = !src || failed === src;
  const image = isEmblem ? faction && factionFlagUrl(faction) : src;
  if (!image) return null;

  return (
    <Box
      component="img"
      className="photo"
      src={image}
      alt=""
      loading={whole ? 'eager' : 'lazy'}
      onError={() => setFailed(src)}
      sx={{
        display: 'block',
        ...(whole ? { maxWidth: '100%', maxHeight: { xs: 300, md: 420 } } : { width: '100%', bgcolor: 'background.default' }),
        ...(isEmblem
          ? { objectFit: 'contain', p: 2, ...(whole && { width: 260 }) }
          : { objectFit: 'cover', objectPosition: 'center 40%', filter: 'sepia(0.35) contrast(1.05)' }),
        ...(sx as object),
      }}
    />
  );
}
