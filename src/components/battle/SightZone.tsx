/**
 * SightZone - what the chosen unit sees, or would see from the place where it is being moved: green in the open, and orange with stripes where a target would have cover.
 */
import { useTheme } from '@mui/material';
import { memo, useDeferredValue, useId, useMemo } from 'react';
import { battleRules } from '../../data/battle';
import { SIGHT_STEP, sightFrom, type Sight } from '../../domain/battle/sight';
import type { Battle } from '../../domain/battle/types';
import type { Point } from '../../domain/map/types';
import { gridArea } from '../../utils/gridArea';

const Zone = memo(function Zone({ battle, x, y }: { battle: Battle } & Point) {
  const id = useId().replace(/[^\w-]/g, '');
  const { colours } = useTheme();
  const { open, cover } = useMemo(() => {
    const { columns, rows, points } = sightFrom(battle, battleRules, { x, y });
    const areaOf = (sight: Sight) => gridArea({ columns, rows, step: SIGHT_STEP, values: points.map((point) => (point === sight ? 0 : 2)) }).area;
    return { open: areaOf('open'), cover: areaOf('cover') };
  }, [battle, x, y]);
  return (
    <g pointerEvents="none" data-testid="sight">
      <pattern id={id} width={1} height={1} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width={0.22} height={1} fill={colours.sightCover} />
      </pattern>
      <path data-sight="open" d={open} fill={colours.sightOpen} fillOpacity={0.22} />
      <path data-sight="cover" d={cover} fill={colours.sightCover} fillOpacity={0.3} />
      {/* The colour is not the only difference. */}
      <path d={cover} fill={`url(#${id})`} fillOpacity={0.45} />
    </g>
  );
});

/** It takes a while, so it follows the pointer when there is time. */
export default function SightZone({ battle, from }: { battle: Battle; from: Point }) {
  return <Zone battle={battle} x={useDeferredValue(from.x)} y={useDeferredValue(from.y)} />;
}
