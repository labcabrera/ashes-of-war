/**
 * ObjectiveMarks - the objectives of a battle: a flag with its number, who controls each one, and how near a unit has to be.
 */
import { useTheme } from '@mui/material';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { battleValues } from '../../data/battle';
import type { Objective, Side } from '../../domain/battle/types';
import { outline } from '../../utils/mapDrawing';

interface Props {
  objectives: Objective[];
  table: { width: number; height: number };
  /** Who controls each one. Without it, nobody does yet. */
  control?: Array<Side | null>;
  hasRange: boolean;
}

const R = 1.35;

export default function ObjectiveMarks({ objectives, table: { width, height }, control, hasRange }: Props) {
  const { t } = useTranslation();
  const { colours, palette } = useTheme();
  const id = useId().replace(/[^\w-]/g, '');
  return (
    <g pointerEvents="none" clipPath={`url(#${id})`}>
      <clipPath id={id}><rect width={width} height={height} /></clipPath>
      {objectives.map(({ id: number, x, y }, index) => {
        const side = control?.[index] ?? null;
        const colour = side === null ? colours.sand : side === 0 ? palette.info.main : palette.warning.main;
        // The sides have different strokes, as their zones and their command do.
        const dashes = side === null ? undefined : side === 0 ? '1.6 0.7' : '0.4 0.6';
        const holder = side === null ? t('battle.objectives.nobody') : t(`battle.side.${side}`);
        return (
          <g key={number} data-objective={number} data-control={side === null ? 'none' : 'AB'[side]} role="img" aria-label={t('battle.objectives.mark', { number, holder })}>
            {hasRange && (
              <>
                <circle cx={x} cy={y} r={battleValues.objectives.range} fill="none" stroke={colours.ground} strokeOpacity={0.6} style={outline(0.45)} />
                <circle data-part="range" cx={x} cy={y} r={battleValues.objectives.range} fill={colour} fillOpacity={0.07} stroke={colour} style={outline(0.24)} strokeDasharray={dashes} />
              </>
            )}
            <g transform={`translate(${x} ${y})`}>
              <circle r={R} fill={colours.ground} fillOpacity={0.92} stroke={colour} strokeWidth={0.2} />
              <path d="M-0.55 0.95V-0.95" stroke={colour} strokeWidth={0.18} />
              <path d="M-0.55 -0.95H0.8V0.15H-0.55z" fill={side === null ? 'none' : colour} stroke={colour} strokeWidth={0.14} />
              <text x={0.13} y={-0.08} textAnchor="middle" fontSize={0.9} fontWeight={700} fill={side === null ? colour : colours.ground}>{side === null ? number : 'AB'[side]}</text>
              {side !== null && <text x={0.3} y={0.95} textAnchor="middle" fontSize={0.75} fontWeight={700} fill={colour}>{number}</text>}
            </g>
          </g>
        );
      })}
    </g>
  );
}
