/**
 * MapDrawing - a map seen from above, in inches. `data-part` says what each part is to whoever listens to the pointer.
 */
import { useTheme } from '@mui/material';
import { forwardRef, useId, type ReactNode, type SVGProps } from 'react';
import { useTranslation } from 'react-i18next';
import type { BattleMap } from '../../domain/map/types';
import { namesOf } from '../../utils/mapDrawing';
import ElementShape, { TerrainPatterns } from './ElementShape';

interface Props extends SVGProps<SVGSVGElement> {
  map: Pick<BattleMap, 'width' | 'height' | 'elements' | 'zones'>;
  /** Without it, the drawing only accompanies a text. */
  label?: string;
  /** Names of the zones, when they do not belong to a side yet. */
  zoneNames?: [string, string];
  /** Shows also the lines of every inch. */
  fineGrid?: boolean;
  /** Space around the table, in inches, for what is drawn at its edges. */
  margin?: number;
  /** The `data-part` that a finger moves instead of scrolling. */
  chosenPart?: string;
  /** Drawn over the map. */
  children?: ReactNode;
}

const MapDrawing = forwardRef<SVGSVGElement, Props>(function MapDrawing({ map, label, zoneNames = ['A', 'B'], fineGrid = false, margin = 0, chosenPart, children, ...svg }, ref) {
  const { t } = useTranslation();
  const { colours, palette } = useTheme();
  const id = useId().replace(/[^\w-]/g, '');
  const { width, height, elements, zones } = map;
  const names = namesOf(elements, t);
  const table = { width, height };
  const partOf = (part: string, name: string) => ({
    'data-part': part,
    ...(label && { role: 'img', 'aria-label': name }),
    ...(part === chosenPart && { 'data-chosen': true }),
  });
  const zoneColours = [palette.info.main, palette.warning.main];
  return (
    <svg
      ref={ref}
      viewBox={`${-margin} ${-margin} ${width + 2 * margin} ${height + 2 * margin}`}
      {...(label ? { role: 'group', 'aria-label': label } : { 'aria-hidden': true })}
      {...svg}
    >
      <defs>
        <TerrainPatterns id={id} />
        <pattern id={`${id}-fine`} width={1} height={1} patternUnits="userSpaceOnUse">
          <path d="M0 0H1M0 0V1" stroke={colours.line} strokeWidth={0.04} />
        </pattern>
        <pattern id={`${id}-grid`} width={6} height={6} patternUnits="userSpaceOnUse">
          <path d="M0 0H6M0 0V6" stroke={colours.line} strokeWidth={0.14} />
        </pattern>
        <clipPath id={`${id}-table`}><rect {...table} /></clipPath>
      </defs>
      <rect {...table} fill={colours.panel} />
      {fineGrid && <rect {...table} fill={`url(#${id}-fine)`} />}
      <rect {...table} fill={`url(#${id}-grid)`} />
      <g clipPath={`url(#${id}-table)`}>
        {zones.map((zone, index) => (
          <g key={index} {...partOf(`zone:${index}`, t(`maps.zones.${index}`))}>
            <rect
              {...zone}
              fill={zoneColours[index]}
              fillOpacity={0.07}
              stroke={zoneColours[index]}
              strokeWidth={0.35}
              strokeDasharray={index === 0 ? '2 1' : '0.5 0.8'}
            />
            <text x={zone.x + 1} y={zone.y + 3} fontSize={2.6} fontWeight={700} fill={zoneColours[index]}>{zoneNames[index]}</text>
          </g>
        ))}
        {elements.map((element) => (
          <g key={element.id} {...partOf(`element:${element.id}`, names.get(element.id)!)}>
            <ElementShape element={element} id={id} />
          </g>
        ))}
      </g>
      <rect {...table} fill="none" stroke={colours.edge} strokeWidth={0.4} />
      {children}
    </svg>
  );
});

export default MapDrawing;
