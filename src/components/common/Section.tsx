/**
 * Section - panel with a heading, for the parts of a profile.
 */
import { Paper, Stack, Typography } from '@mui/material';
import type { SvgIconComponent } from '@mui/icons-material';
import type { ReactNode } from 'react';

export default function Section({ title, icon: Icon, children }: { title: string; icon: SvgIconComponent; children: ReactNode }) {
  return (
    <Paper component="section" sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
        <Icon sx={{ fontSize: 24, color: 'secondary.main' }} />
        <Typography variant="h2" sx={{ fontSize: '1.5rem' }}>{title}</Typography>
      </Stack>
      {children}
    </Paper>
  );
}
