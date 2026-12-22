/**
 * ProfileHead - top of the profile of a unit, a weapon or a company: name, main facts and photograph.
 */
import { Box, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import type { FactionId } from '../../domain/types';
import { usePageTitle } from '../../hooks/usePageTitle';
import { factionFlagUrl } from '../../utils/images';

interface Props {
  title: string;
  faction?: FactionId;
  /** Short facts below the name, starting with the faction. */
  facts: Array<string | undefined>;
  photo: ReactNode;
  children?: ReactNode;
}

export default function ProfileHead({ title, faction, facts, photo, children }: Props) {
  usePageTitle(title);
  return (
    <Paper
      component="section"
      sx={{ overflow: 'hidden', display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) fit-content(50%)' } }}
    >
      <Box sx={{ p: { xs: 2, md: 3 }, order: { xs: 1, md: 0 } }}>
        <Typography variant="h1" sx={{ overflowWrap: 'anywhere' }}>{title}</Typography>
        <Stack direction="row" spacing={1.25} sx={{ mt: 1.25, alignItems: 'center' }}>
          {faction && (
            <Box component="img" src={factionFlagUrl(faction)} alt="" sx={{ height: 22, width: 33, objectFit: 'cover', flexShrink: 0 }} />
          )}
          <Typography color="text.secondary">{facts.filter(Boolean).join(' · ')}</Typography>
        </Stack>
        {children}
      </Box>
      <Box sx={{ display: 'grid', placeItems: 'center', bgcolor: 'background.default' }}>{photo}</Box>
    </Paper>
  );
}
