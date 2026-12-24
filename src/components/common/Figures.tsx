/**
 * Figures - main values of a profile, in large type.
 */
import { Box, Typography } from '@mui/material';
import GameIcon, { type GameIconId } from '../symbols/GameIcon';

interface Figure {
  label: string;
  value: string | number;
  icon?: GameIconId;
}

export default function Figures({ figures }: { figures: Figure[] }) {
  return (
    <Box
      sx={{ mt: 2.5, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))', gap: 2 }}
    >
      {figures.map(({ label, value, icon }) => (
        <Box key={label} sx={{ borderTop: 3, borderColor: 'secondary.main', pt: 0.75 }}>
          <Typography color="text.secondary" sx={{ lineHeight: 1.2 }}>{label}</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {icon && <GameIcon icon={icon} sx={{ fontSize: 30, color: 'secondary.main' }} />}
            <Typography sx={{ typography: 'h1', fontSize: '2.75rem' }}>{value}</Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
