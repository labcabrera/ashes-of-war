/**
 * UndoMove - the icon under the last unit that has moved, to take it back.
 */
import { useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { Point } from '../../domain/map/types';

const RADIUS = 0.85;
/** Around the unit, the best places first. */
const PLACES = [[0, 3.3], [-2.6, 2.9], [2.6, 2.9], [0, -3], [-2.6, -2.6], [2.6, -2.6]] as const;

interface Props {
  at: Point;
  /** Something else that is dragged beside the unit. */
  handle?: Point;
  /** Size of the table. */
  table: { width: number; height: number };
  onUndo: () => void;
}

export default function UndoMove({ at, handle, table, onUndo }: Props) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const places = PLACES.map(([x, y]) => ({ x: at.x + x, y: at.y + y }));
  const { x, y } = places.find((place) =>
    place.x > 0 && place.y > 0 && place.x < table.width && place.y < table.height
      && (!handle || Math.hypot(place.x - handle.x, place.y - handle.y) > 2.2)) ?? places[0]!;
  return (
    <g
      data-part="undo"
      role="button"
      tabIndex={0}
      aria-label={t('battle.undoMove')}
      transform={`translate(${x} ${y})`}
      style={{ cursor: 'pointer' }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onUndo();
      }}
    >
      <title>{t('battle.undoMove')}</title>
      <circle r={RADIUS} fill={colours.ground} stroke={colours.sand} strokeWidth={0.15} />
      <path transform="scale(0.055) translate(-12 -12)" d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8" fill={colours.sand} />
    </g>
  );
}
