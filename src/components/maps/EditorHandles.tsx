/**
 * EditorHandles - exact outline of what is chosen, and the points to change it with the pointer.
 */
import { rotate } from '../../domain/map/geometry';
import { ELLIPSES, isLine, type BattleMap, type MapElement, type Point } from '../../domain/map/types';

interface Props {
  map: BattleMap;
  element?: MapElement;
  zoneIndex?: 0 | 1;
  /** Radius of the points, in inches. */
  size: number;
  colour: string;
}

export default function EditorHandles({ map, element, zoneIndex, size, colour }: Props) {
  const outline = { fill: 'none', stroke: colour, strokeWidth: size / 4, pointerEvents: 'none' } as const;
  const handle = (part: string, { x, y }: Point, isFilled = true, radius = size) => (
    <circle
      key={part}
      data-part={part}
      data-chosen
      cx={x}
      cy={y}
      r={radius}
      fill={colour}
      fillOpacity={isFilled ? 1 : 0.35}
      stroke={colour}
      strokeWidth={size / 4}
      style={{ cursor: 'grab' }}
    />
  );

  if (zoneIndex !== undefined) {
    const { x, y, width, height } = map.zones[zoneIndex];
    return (
      <>
        <rect {...map.zones[zoneIndex]} {...outline} />
        {handle(`corner:${zoneIndex}:start`, { x, y })}
        {handle(`corner:${zoneIndex}:end`, { x: x + width, y: y + height })}
      </>
    );
  }
  if (!element) return null;

  if (isLine(element)) {
    const { points } = element;
    return (
      <>
        <polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} {...outline} />
        {points.slice(1).map((to, index) => {
          const from = points[index]!;
          return handle(`middle:${index}`, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, false, size * 0.8);
        })}
        {points.map((point, index) => handle(`point:${index}`, point))}
      </>
    );
  }

  const { x, y, width, height, angle } = element;
  const at = (local: Point): Point => {
    const turned = rotate(local, angle);
    return { x: x + turned.x, y: y + turned.y };
  };
  const up = at({ x: 0, y: -height / 2 - size * 3 });
  // On the other side when it would be out of the table.
  const isUp = up.x >= 0 && up.y >= 0 && up.x <= map.width && up.y <= map.height;
  const edge = at({ x: 0, y: isUp ? -height / 2 : height / 2 });
  const knob = isUp ? up : at({ x: 0, y: height / 2 + size * 3 });
  return (
    <>
      <g transform={`translate(${x} ${y}) rotate(${angle})`}>
        {ELLIPSES.includes(element.kind)
          ? <ellipse rx={width / 2} ry={height / 2} {...outline} />
          : <rect x={-width / 2} y={-height / 2} width={width} height={height} {...outline} />}
      </g>
      <line x1={edge.x} y1={edge.y} x2={knob.x} y2={knob.y} {...outline} />
      {handle(`rotate:${isUp ? 'up' : 'down'}`, knob)}
      {handle('resize', at({ x: width / 2, y: height / 2 }))}
    </>
  );
}
