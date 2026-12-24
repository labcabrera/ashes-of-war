/**
 * TurnHandle - what is dragged to turn a unit on the table. It is in front of it, or behind when there is no room.
 */
import { useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { Point } from '../../domain/map/types';

/** Beyond the counters of a unit that looks down, also with its photograph. */
const DISTANCE = 4.4;
const RADIUS = 0.75;

interface Props {
  at: Point;
  angle: number;
  /** Size of the table. */
  table: { width: number; height: number };
  /** Whether it is behind, while it is being dragged. */
  isBehind?: boolean;
}

function handleAt(at: Point, angle: number): Point {
  const radians = (angle * Math.PI) / 180;
  return { x: at.x + Math.cos(radians) * DISTANCE, y: at.y + Math.sin(radians) * DISTANCE };
}

/** Where the handle of a unit is. */
// eslint-disable-next-line react-refresh/only-export-components
export function handleOf({ at, angle, table, isBehind }: Props): Point & { behind: boolean } {
  const front = handleAt(at, angle);
  const fits = front.x >= 0 && front.y >= 0 && front.x <= table.width && front.y <= table.height;
  const behind = isBehind ?? !fits;
  return { ...(behind ? handleAt(at, angle + 180) : front), behind };
}

export default function TurnHandle(props: Props) {
  const { t } = useTranslation();
  const { colours } = useTheme();
  const { at, angle } = props;
  const { x, y, behind } = handleOf(props);
  return (
    <g data-part={behind ? 'turn:behind' : 'turn:front'} data-testid="turn-handle" style={{ cursor: 'grab', touchAction: 'none' }}>
      <title>{t('battle.turnHandle')}</title>
      <line x1={at.x} y1={at.y} x2={x} y2={y} stroke={colours.sand} strokeWidth={0.15} strokeDasharray="0.4 0.3" pointerEvents="none" />
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        {/* Easier to press than the drawing. */}
        <circle r={1.3} fill="transparent" />
        <circle r={RADIUS} fill={colours.sand} stroke={colours.ground} strokeWidth={0.15} />
        <path d="M-0.12 -0.42A0.8 0.8 0 0 1 -0.12 0.42M-0.32 -0.3L-0.12 -0.45L0.1 -0.3M-0.32 0.3L-0.12 0.45L0.1 0.3" fill="none" stroke={colours.ground} strokeWidth={0.15} />
      </g>
    </g>
  );
}
