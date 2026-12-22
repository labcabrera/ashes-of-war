/**
 * TravellingPhoto - wraps a card of a list: the card rises when it appears, and its photograph moves
 * to the profile it opens, and back. Only the card of the page that is being opened or left has the
 * shared name, which must be unique.
 */
import { Box } from '@mui/material';
import { useState, type ReactNode } from 'react';
import { useViewTransitionState } from 'react-router-dom';
import { riseSx, travellingPhotoSx } from './photoCard';

interface Props {
  to: string;
  /** Position in the list: the first cards rise one after another. */
  index: number;
  children: ReactNode;
}

export default function TravellingPhoto({ to, index, children }: Props) {
  const isTravelling = useViewTransitionState(to);
  // A card that receives its photograph is already in place.
  const [rises] = useState(!isTravelling);
  return (
    <Box sx={{ height: '100%', ...(rises && riseSx(index)), ...(isTravelling && { '& img.photo': travellingPhotoSx }) }}>
      {children}
    </Box>
  );
}
