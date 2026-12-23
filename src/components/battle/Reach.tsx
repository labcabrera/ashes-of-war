/**
 * Reach - how far a unit can go in a straight line from the end of its path, in every direction.
 */
import { useTheme } from '@mui/material';
import { useMemo } from 'react';
import { battleRules } from '../../data/battle';
import { walk, type Placed } from '../../domain/battle/field';
import type { Battle } from '../../domain/battle/types';
import type { Point } from '../../domain/map/types';
import type { Pace } from '../../domain/types';

/** Directions in which it is measured. */
const RAYS = 48;
/** Farther than any table. */
const FAR = 200;

export default function Reach({ battle, unit, pace, path }: { battle: Battle; unit: Placed; pace: Pace; path: Point[] }) {
  const { colours } = useTheme();
  const points = useMemo(() => {
    const from = path[path.length - 1] ?? unit.at;
    return Array.from({ length: RAYS }, (_, ray) => {
      const angle = (ray * 2 * Math.PI) / RAYS;
      const far = { x: from.x + Math.cos(angle) * FAR, y: from.y + Math.sin(angle) * FAR };
      const { x, y } = walk(battle, battleRules, unit, pace, [...path, far]).end;
      return `${x},${y}`;
    }).join(' ');
  }, [battle, unit, pace, path]);
  return (
    <polygon points={points} fill={colours.sand} fillOpacity={0.08} stroke={colours.sand} strokeWidth={0.15} strokeDasharray="0.6 0.4" pointerEvents="none" />
  );
}
