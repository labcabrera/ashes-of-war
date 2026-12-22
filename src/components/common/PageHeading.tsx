/**
 * PageHeading - main heading of a page, the same on all of them, with its introduction and actions.
 */
import { Box, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { usePageTitle } from '../../hooks/usePageTitle';

interface Props {
  title: string;
  intro?: ReactNode;
  /** Buttons, at the end of the line. */
  children?: ReactNode;
}

export default function PageHeading({ title, intro, children }: Props) {
  usePageTitle(title);
  return (
    <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center', mb: 2.5 }}>
      <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
        <Typography variant="h1" sx={{ overflowWrap: 'anywhere' }}>{title}</Typography>
        {intro && <Typography color="text.secondary" sx={{ mt: 0.75, maxWidth: '70ch' }}>{intro}</Typography>}
      </Box>
      {children}
    </Stack>
  );
}
