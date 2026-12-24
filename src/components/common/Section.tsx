/**
 * Section - panel with a heading, for the parts of a profile.
 */
import { Paper, Stack, Typography } from '@mui/material';
import type { SvgIconComponent } from '@mui/icons-material';
import type { ReactNode } from 'react';
import GameIcon, { type GameIconId } from '../symbols/GameIcon';

export default function Section({ title, icon: Icon, children }: { title: string; icon: SvgIconComponent | GameIconId; children: ReactNode }) {
  const iconSx = { fontSize: 24, color: 'secondary.main' };
  return (
    <Paper component="section" sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
        {typeof Icon === 'string' ? <GameIcon icon={Icon} sx={iconSx} /> : <Icon sx={iconSx} />}
        <Typography variant="h2" sx={{ fontSize: '1.5rem' }}>{title}</Typography>
      </Stack>
      {children}
    </Paper>
  );
}
