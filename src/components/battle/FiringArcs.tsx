/**
 * FiringArcs - where the weapons of the chosen unit can fire: a ring for every direction, and an angle for those that only point to one side.
 * Machine guns alone have dotted lines.
 */
import { useTheme } from '@mui/material';
import { useId } from 'react';
import { battleRules } from '../../data/battle';
import { arcsOf } from '../../domain/battle/arcs';
import type { Placed } from '../../domain/battle/field';
import { outline } from '../../utils/mapDrawing';

/** Out of the unit, its counters and its handle. */
const RING = 5.6;

export default function FiringArcs({ unit, table }: { unit: Placed; table: { width: number; height: number } }) {
  const id = useId().replace(/[^\w-]/g, '');
  const { colours, palette } = useTheme();
  const { x, y } = unit.at;
  const far = Math.hypot(table.width, table.height);
  const to = (degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    return `${(x + Math.cos(radians) * far).toFixed(2)} ${(y + Math.sin(radians) * far).toFixed(2)}`;
  };
  return (
    <g pointerEvents="none" clipPath={`url(#${id})`} data-testid="arcs">
      <clipPath id={id}><rect width={table.width} height={table.height} /></clipPath>
      {arcsOf(unit, battleRules).map(({ angle, span, hasGun }) => {
        const dashes = hasGun ? undefined : '0.25 0.6';
        const isRound = span === 360;
        const shape = { fill: 'none', strokeLinecap: 'round' as const };
        const draw = (props: object) => (isRound
          ? <circle cx={x} cy={y} r={RING} {...shape} {...props} />
          : <path d={`M${to(angle - span / 2)}L${x} ${y}L${to(angle + span / 2)}`} {...shape} {...props} />);
        return (
          <g key={`${angle}:${span}`} data-span={span} data-angle={angle}>
            {!isRound && <path d={`M${x} ${y}L${to(angle - span / 2)}A${far} ${far} 0 ${span > 180 ? 1 : 0} 1 ${to(angle + span / 2)}Z`} fill={palette.primary.main} fillOpacity={hasGun ? 0.12 : 0.06} />}
            {/* A dark edge, so that it is seen over any terrain. */}
            {draw({ stroke: colours.ground, strokeOpacity: 0.6, style: outline(0.4) })}
            {draw({ stroke: palette.primary.main, style: outline(0.2), strokeDasharray: dashes })}
          </g>
        );
      })}
    </g>
  );
}
