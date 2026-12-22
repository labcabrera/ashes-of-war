/**
 * Figures - main values of a profile, in large type.
 */
import { Box, Typography } from '@mui/material';

interface Figure {
  label: string;
  value: string | number;
}

export default function Figures({ figures }: { figures: Figure[] }) {
  return (
    <Box
      sx={{ mt: 2.5, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))', gap: 2 }}
    >
      {figures.map(({ label, value }) => (
        <Box key={label} sx={{ borderTop: 3, borderColor: 'secondary.main', pt: 0.75 }}>
          <Typography color="text.secondary" sx={{ lineHeight: 1.2 }}>{label}</Typography>
          <Typography sx={{ typography: 'h1', fontSize: '2.75rem' }}>{value}</Typography>
        </Box>
      ))}
    </Box>
  );
}
