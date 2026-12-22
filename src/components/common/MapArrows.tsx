/**
 * MapArrows - front line and lines of advance that draw themselves on the map, as with a grease
 * pencil. Decorative: only for the ground of a page, never over a photograph.
 */
import { Box, useTheme, type SxProps } from '@mui/material';

const STROKES = [
  { colour: 'blue', delay: 0, path: 'M12 34C70 60 96 22 150 46S236 92 300 62 392 30 452 58' },
  // Short marks along the front, on the side of its defenders.
  { colour: 'blue', delay: 0.35, path: 'M40 45l-5 15M92 40l-3 15M150 46l-7 14M212 74l-5 15M268 73l3 15M330 50l4 15M396 42l1 16' },
  { colour: 'red', delay: 0.5, path: 'M36 150C84 142 118 128 150 84m-28 12l30-16 4 33' },
  { colour: 'red', delay: 0.7, path: 'M196 156C266 158 318 142 356 92m-31 14l34-18 4 36' },
] as const;

export default function MapArrows({ sx }: { sx?: SxProps }) {
  const { colours } = useTheme();
  return (
    <Box component="svg" viewBox="0 0 464 170" aria-hidden sx={{ display: 'block', overflow: 'visible', ...(sx as object) }}>
      {STROKES.map(({ colour, delay, path }) => (
        <path
          key={path}
          d={path}
          pathLength={1}
          fill="none"
          stroke={colours[colour]}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1 1"
          style={{ animation: `draw 0.9s ${delay}s ease-out backwards` }}
        />
      ))}
    </Box>
  );
}
