/**
 * Look of the cards with a photograph on top, which grows slightly under the pointer.
 */
export const photoCardSx = {
  height: '100%',
  p: 0,
  bgcolor: '#1a1c20',
  border: '1px solid #4a4030',
  transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
  '&:hover, &:focus-within': {
    transform: 'translateY(-3px)',
    boxShadow: '0 8px 18px rgba(0,0,0,0.45)',
    borderColor: 'secondary.main',
  },
  '& img': { transition: 'transform 0.3s ease' },
  '&:hover img': { transform: 'scale(1.05)' },
  '@media (prefers-reduced-motion: reduce)': {
    '&, & img': { transition: 'none' },
    '&:hover, &:focus-within, &:hover img': { transform: 'none' },
  },
} as const;
