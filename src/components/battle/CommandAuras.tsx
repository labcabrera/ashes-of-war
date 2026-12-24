/**
 * CommandAuras - how far each unit with a command keyword is in command. The units inside recover organisation better.
 */
import { useTheme } from '@mui/material';
import { useId } from 'react';
import { battleRules } from '../../data/battle';
import { isPlaced, profileOf } from '../../domain/battle/field';
import type { Battle } from '../../domain/battle/types';
import { commandRange } from '../../domain/keywords';
import { outline } from '../../utils/mapDrawing';

export default function CommandAuras({ battle }: { battle: Pick<Battle, 'units' | 'map'> }) {
  const id = useId().replace(/[^\w-]/g, '');
  const { colours, palette } = useTheme();
  const { width, height } = battle.map;
  const auras = battle.units.filter(isPlaced).flatMap((unit) => {
    const range = commandRange(profileOf(unit, battleRules).keywords);
    return range === undefined ? [] : [{ unit, range }];
  });
  return (
    <g pointerEvents="none" clipPath={`url(#${id})`}>
      <clipPath id={id}><rect width={width} height={height} /></clipPath>
      {auras.map(({ unit, range }) => {
        const colour = unit.side === 0 ? palette.info.main : palette.warning.main;
        const circle = { cx: unit.at.x, cy: unit.at.y, r: range, fill: 'none' };
        return (
          <g key={unit.id} data-aura={unit.id}>
            <circle {...circle} stroke={colours.ground} strokeOpacity={0.6} style={outline(0.3)} />
            {/* The sides have different strokes, as their zones do. */}
            <circle {...circle} fill={colour} fillOpacity={0.06} stroke={colour} strokeOpacity={0.85} style={outline(0.13)} strokeDasharray={unit.side === 0 ? '1.6 0.7' : '0.4 0.6'} />
          </g>
        );
      })}
    </g>
  );
}
