/**
 * ElementShape - drawing of one element of terrain. Each kind has its own shape or pattern, so that they can be told
 * apart without colours.
 */
import { alpha, useTheme } from '@mui/material';
import { isLine, type AreaElement, type LineElement, type MapElement } from '../../domain/map/types';
import { outlineOf } from '../../utils/mapDrawing';

/** Patterns shared by the elements of a drawing. Their names start with `id`, which is different in each one. */
export function TerrainPatterns({ id }: { id: string }) {
  const { colours, palette } = useTheme();
  return (
    <>
      <pattern id={`${id}-trees`} width={2.6} height={2.6} patternUnits="userSpaceOnUse" patternTransform="scale(0.7)">
        <circle cx={0.8} cy={0.8} r={0.6} fill={alpha(palette.success.main, 0.75)} />
        <circle cx={2.1} cy={2.1} r={0.45} fill={alpha(palette.success.main, 0.5)} />
      </pattern>
      <pattern id={`${id}-rubble`} width={0.9} height={0.9} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0V0.9" stroke={colours.sand} strokeWidth={0.35} />
      </pattern>
      <pattern id={`${id}-bricks`} width={1} height={1} patternUnits="userSpaceOnUse">
        <path d="M0 0V1" stroke={colours.ground} strokeWidth={0.35} />
      </pattern>
      <pattern id={`${id}-planks`} width={0.8} height={0.8} patternUnits="userSpaceOnUse">
        <path d="M0 0V0.8" stroke={colours.ground} strokeWidth={0.2} />
      </pattern>
    </>
  );
}

function AreaShape({ element, id }: { element: AreaElement; id: string }) {
  const { colours, palette } = useTheme();
  const { kind, width, height } = element;
  const box = { x: -width / 2, y: -height / 2, width, height };
  const oval = (scale: number) => ({ rx: (width / 2) * scale, ry: (height / 2) * scale });
  switch (kind) {
    case 'woods': {
      const d = outlineOf(width, height);
      return (
        <>
          <path d={d} fill={alpha(palette.success.main, 0.18)} stroke={palette.success.main} strokeWidth={0.25} />
          <path d={d} fill={`url(#${id}-trees)`} />
        </>
      );
    }
    case 'hill':
      return [1, 0.68, 0.36].map((scale) => (
        <ellipse key={scale} {...oval(scale)} fill={alpha(colours.accent, 0.1)} stroke={colours.accentDark} strokeWidth={0.22} />
      ));
    case 'crater':
      return (
        <>
          <ellipse {...oval(1)} fill={colours.ground} stroke={colours.muted} strokeWidth={0.3} strokeDasharray="0.5 0.35" />
          <ellipse {...oval(0.45)} fill={colours.edge} />
        </>
      );
    case 'building': {
      // A hip roof: a cross would be the symbol of the infantry.
      const [ridgeX, ridgeY] = width >= height
        ? [Math.max((width - height) / 2, width * 0.15), 0]
        : [0, Math.max((height - width) / 2, height * 0.15)];
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
      const edges = corners.map(([x, y]) => `M${(x * width) / 2} ${(y * height) / 2}L${x * ridgeX} ${y * ridgeY}`);
      return (
        <>
          <rect {...box} fill={colours.accentDark} stroke={colours.sand} strokeWidth={0.3} />
          <path
            d={`${edges.join('')}M${-ridgeX} ${-ridgeY}L${ridgeX} ${ridgeY}`}
            stroke={colours.ground}
            strokeWidth={0.2}
          />
        </>
      );
    }
    case 'ruins':
      return (
        <>
          <rect {...box} fill={colours.ground} />
          <rect {...box} fill={`url(#${id}-rubble)`} stroke={colours.sand} strokeWidth={0.35} strokeDasharray="1.2 0.7" />
        </>
      );
    case 'wall':
      return (
        <>
          <rect {...box} fill={colours.muted} stroke={colours.sand} strokeWidth={0.15} />
          {/* The edge is not seen: it makes a thin wall easier to pick. */}
          <rect {...box} fill={`url(#${id}-bricks)`} stroke="transparent" strokeWidth={0.8} />
        </>
      );
    case 'trench': {
      const steps = Math.max(2, Math.round(width));
      const points = Array.from({ length: steps + 1 }, (_, i) => `${box.x + (i * width) / steps},${(i % 2 ? 0.3 : -0.3) * height}`);
      return (
        <>
          <rect {...box} rx={0.3} fill={colours.ground} stroke={colours.edge} strokeWidth={0.2} />
          <polyline points={points.join(' ')} fill="none" stroke={colours.accent} strokeWidth={0.3} />
        </>
      );
    }
    case 'bridge':
      return (
        <>
          <rect {...box} fill={colours.accent} />
          <rect {...box} fill={`url(#${id}-planks)`} />
          <path d={`M${box.x} ${box.y}h${width}M${box.x} ${height / 2}h${width}`} stroke={colours.sand} strokeWidth={0.45} />
        </>
      );
  }
}

function LineShape({ element }: { element: LineElement }) {
  const { colours, palette } = useTheme();
  const { kind, width } = element;
  const line = {
    points: element.points.map(({ x, y }) => `${x},${y}`).join(' '),
    fill: 'none',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  if (kind === 'river') {
    return (
      <>
        <polyline {...line} stroke={colours.mandatory} strokeWidth={width} />
        <polyline {...line} stroke={alpha(palette.info.main, 0.35)} strokeWidth={width} />
        <polyline {...line} stroke={palette.info.main} strokeWidth={0.25} strokeDasharray="2.5 1.5 0.5 1.5" />
      </>
    );
  }
  return (
    <>
      <polyline {...line} stroke={colours.muted} strokeWidth={width} />
      <polyline {...line} stroke={colours.line} strokeWidth={Math.max(0.2, width - 0.5)} />
      <polyline {...line} stroke={colours.sand} strokeWidth={0.18} strokeDasharray="1.2 1.2" />
    </>
  );
}

/** `id` is the one given to the patterns of the drawing. */
export default function ElementShape({ element, id }: { element: MapElement; id: string }) {
  if (isLine(element)) return <LineShape element={element} />;
  return (
    <g transform={`translate(${element.x} ${element.y}) rotate(${element.angle})`}>
      <AreaShape element={element} id={id} />
    </g>
  );
}
