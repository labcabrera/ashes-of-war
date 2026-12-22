/**
 * Look of the cards with a photograph on top. Under the pointer, or with the focus inside, the card
 * lifts and the photograph comes closer. Nothing is ever drawn over the photograph.
 */
import { colours, motion } from '../../theme';

export const photoCardSx = {
  height: '100%',
  p: 0,
  bgcolor: 'background.paper',
  border: '1px solid',
  borderColor: 'divider',
  transition: `transform ${motion.quick}, box-shadow ${motion.quick}, border-color ${motion.quick}`,
  '& img': { transition: `transform ${motion.slow}` },
  '&:hover, &:focus-within': {
    transform: 'translateY(-4px)',
    boxShadow: '0 12px 24px rgba(0,0,0,0.45)',
    borderColor: colours.accent,
  },
  '&:hover img.photo, &:focus-within img.photo': { transform: 'scale(1.05)' },
} as const;

/** Name shared by the photograph of a card and that of its profile. index.css animates it. */
export const travellingPhotoSx = { viewTransitionName: 'photo' } as const;

/** Entrance of the elements of a list. The animation is in index.css. */
export const riseSx = (index: number) => ({ animation: `rise ${motion.slow} ${Math.min(index, 11) * 30}ms backwards` });
