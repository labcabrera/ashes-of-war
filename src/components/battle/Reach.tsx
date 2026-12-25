/**
 * Reach - the zone where a unit can go, with its outline.
 */
import { useTheme } from '@mui/material';
import { useMemo } from 'react';
import { REACH_STEP, type Reach as Zone } from '../../domain/battle/reach';
import { gridArea } from '../../utils/gridArea';
import { outline } from '../../utils/mapDrawing';

/** Only where the unit may end. */
function draw({ columns, rows, used, mayEnd }: Zone) {
  const values = Array.from(used, (cost, index) =>
    cost <= 1 && !mayEnd({ x: (index % columns) * REACH_STEP, y: Math.floor(index / columns) * REACH_STEP }) ? Infinity : cost);
  return gridArea({ columns, rows, step: REACH_STEP, values });
}

export default function Reach({ reach }: { reach: Zone }) {
  const { colours } = useTheme();
  const { area, line } = useMemo(() => draw(reach), [reach]);
  return (
    <g pointerEvents="none" data-testid="reach">
      <path d={area} fill={colours.sand} fillOpacity={0.14} />
      <path d={line} fill="none" stroke={colours.sand} style={outline(0.18)} strokeLinecap="round" />
    </g>
  );
}
