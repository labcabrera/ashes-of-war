/**
 * TravellingPhoto - wraps a card so that its photograph moves to the profile it opens, and back.
 * Only the card of the page that is being opened or left has the shared name, which must be unique.
 */
import { Box } from '@mui/material';
import type { ReactNode } from 'react';
import { useViewTransitionState } from 'react-router-dom';
import { travellingPhotoSx } from './photoCard';

export default function TravellingPhoto({ to, children }: { to: string; children: ReactNode }) {
  const isTravelling = useViewTransitionState(to);
  return <Box sx={{ height: '100%', ...(isTravelling && { '& img.photo': travellingPhotoSx }) }}>{children}</Box>;
}
