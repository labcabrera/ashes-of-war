/**
 * ElementShape - drawing of one element of terrain. Each kind has its own shape or pattern, so that they can be told
 * apart without colours. From near, each one has more detail inside the same limits, always with patterns: they cost the same in a
 * small wood and in a large one.
 */
import { alpha, useTheme } from '@mui/material';
import { isLine, type AreaElement, type LineElement, type MapElement } from '../../domain/map/types';
import { hachuresOf, outline, outlineOf } from '../../utils/mapDrawing';

/** Crowns of trees in a square of 4 inches, seen from near. Each one is repeated at the other side of the edges that it crosses. */
const CROWNS = [[0.7, 0.8, 0.62], [2.05, 0.55, 0.5], [3.25, 1.1, 0.66], [1.35, 1.95, 0.7], [2.6, 2.3, 0.56], [0.45, 2.95, 0.55], [1.8, 3.25, 0.6], [3.35, 3.2, 0.68]] as const;

/** Patterns shared by the elements of a drawing. Their names start with `id`, which is different in each one. */
export function TerrainPatterns({ id }: { id: string }) {
  const { colours, palette } = useTheme();
  const trees = palette.success.main;
  return (
    <>
      <pattern id={`${id}-trees`} width={2.6} height={2.6} patternUnits="userSpaceOnUse" patternTransform="scale(0.7)">
        <circle cx={0.8} cy={0.8} r={0.6} fill={alpha(trees, 0.75)} />
        <circle cx={2.1} cy={2.1} r={0.45} fill={alpha(trees, 0.5)} />
      </pattern>
      <pattern id={`${id}-trees-near`} width={4} height={4} patternUnits="userSpaceOnUse" patternTransform="scale(0.8)">
        {CROWNS.flatMap(([x, y, r]) => [-4, 0, 4].flatMap((dx) => [-4, 0, 4].map((dy) => ({ x: x + dx, y: y + dy, r }))))
          .filter(({ x, y, r }) => x > -r && y > -r && x < 4 + r && y < 4 + r)
          .map(({ x, y, r }) => (
            <g key={`${x} ${y}`}>
              <circle cx={x + 0.1} cy={y + 0.14} r={r} fill={alpha(colours.ground, 0.7)} />
              <circle cx={x} cy={y} r={r} fill={palette.success.dark} />
              <circle cx={x - r * 0.22} cy={y - r * 0.25} r={r * 0.6} fill={alpha(trees, 0.55)} />
              <circle cx={x} cy={y} r={0.07} fill={colours.ground} />
            </g>
          ))}
      </pattern>
      <pattern id={`${id}-rubble`} width={0.9} height={0.9} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0V0.9" stroke={colours.sand} strokeWidth={0.35} />
      </pattern>
      <pattern id={`${id}-stones`} width={1.6} height={1.6} patternUnits="userSpaceOnUse">
        <path
          d="M0.1 0.25L0.5 0.1L0.7 0.4L0.35 0.6ZM0.95 0.15L1.35 0.2L1.4 0.5L1 0.55ZM0.2 0.95L0.55 0.85L0.65 1.2L0.3 1.35ZM0.9 0.85L1.2 0.75L1.5 1.05L1.25 1.4L0.95 1.25Z"
          fill={colours.accentDark}
          stroke={colours.sand}
          strokeWidth={0.05}
        />
      </pattern>
      <pattern id={`${id}-tiles`} width={0.4} height={0.36} patternUnits="userSpaceOnUse">
        <path d="M0 0.18H0.4M0 0.36H0.4M0.1 0V0.18M0.3 0.18V0.36" stroke={alpha(colours.ground, 0.5)} strokeWidth={0.03} />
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

function AreaShape({ element, id, isNear }: { element: AreaElement; id: string; isNear: boolean }) {
  const { colours, palette } = useTheme();
  const { kind, width, height } = element;
  const box = { x: -width / 2, y: -height / 2, width, height };
  const oval = (scale: number) => ({ rx: (width / 2) * scale, ry: (height / 2) * scale });
  switch (kind) {
    case 'woods': {
      const d = outlineOf(width, height);
      return (
        <>
          <path d={d} fill={alpha(palette.success.main, 0.18)} stroke={palette.success.main} style={outline(0.25)} />
          <path d={d} fill={`url(#${id}-trees${isNear ? '-near' : ''})`} />
        </>
      );
    }
    case 'hill':
      return (
        <>
          {[1, ...(isNear ? [0.84] : []), 0.68, ...(isNear ? [0.52] : []), 0.36].map((scale) => (
            <ellipse key={scale} {...oval(scale)} fill={alpha(colours.relief, 0.22)} stroke={colours.relief} style={outline(0.16)} />
          ))}
          <path d={hachuresOf(width, height)} stroke={colours.relief} style={outline(0.12)} />
        </>
      );
    case 'crater':
      return (
        <>
          <ellipse {...oval(1)} fill={colours.ground} stroke={colours.muted} style={outline(0.3)} strokeDasharray="0.5 0.35" />
          {isNear && <ellipse {...oval(0.74)} fill="none" stroke={colours.line} style={outline(0.2)} strokeDasharray="0.3 0.2" />}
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
          <rect {...box} fill={colours.accentDark} stroke={colours.sand} style={outline(0.3)} />
          {isNear && <rect {...box} fill={`url(#${id}-tiles)`} />}
          <path d={`${edges.join('')}M${-ridgeX} ${-ridgeY}L${ridgeX} ${ridgeY}`} stroke={colours.ground} style={outline(0.2)} />
        </>
      );
    }
    case 'ruins':
      return (
        <>
          <rect {...box} fill={colours.ground} />
          <rect {...box} fill={`url(#${id}-${isNear ? 'stones' : 'rubble'})`} stroke={colours.sand} style={outline(0.35)} strokeDasharray="1.2 0.7" />
        </>
      );
    case 'wall':
      return (
        <>
          <rect {...box} fill={colours.muted} stroke={colours.sand} style={outline(0.15)} />
          {/* The edge is not seen: it makes a thin wall easier to pick. */}
          <rect {...box} fill={`url(#${id}-bricks)`} stroke="transparent" strokeWidth={0.8} />
        </>
      );
    case 'trench': {
      const steps = Math.max(2, Math.round(width));
      const points = Array.from({ length: steps + 1 }, (_, i) => `${box.x + (i * width) / steps},${(i % 2 ? 0.3 : -0.3) * height}`);
      return (
        <>
          <rect {...box} rx={0.3} fill={colours.ground} stroke={colours.edge} style={outline(0.2)} />
          {/* Sandbags along the edge. */}
          {isNear && <rect {...box} rx={0.3} fill="none" stroke={colours.muted} strokeWidth={0.18} strokeDasharray="0.36 0.08" />}
          <polyline points={points.join(' ')} fill="none" stroke={colours.accent} style={outline(0.3)} />
        </>
      );
    }
    case 'bridge':
      return (
        <>
          <rect {...box} fill={colours.accent} />
          <rect {...box} fill={`url(#${id}-planks)`} />
          <path d={`M${box.x} ${box.y}h${width}M${box.x} ${height / 2}h${width}`} stroke={colours.sand} style={outline(0.45)} />
        </>
      );
  }
}

function LineShape({ element, isNear }: { element: LineElement; isNear: boolean }) {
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
        {/* Deeper water in the middle. */}
        {isNear && <polyline {...line} stroke={alpha(colours.mandatory, 0.55)} strokeWidth={width * 0.55} />}
        <polyline {...line} stroke={palette.info.main} style={outline(0.25)} strokeDasharray="2.5 1.5 0.5 1.5" />
      </>
    );
  }
  return (
    <>
      <polyline {...line} stroke={colours.muted} strokeWidth={width} />
      <polyline {...line} stroke={colours.line} strokeWidth={Math.max(0.2, width - 0.5)} />
      {/* The two ruts are a wide line with a narrower one over it. */}
      {isNear && <polyline {...line} stroke={alpha(colours.ground, 0.45)} strokeWidth={width * 0.5} />}
      {isNear && <polyline {...line} stroke={colours.line} strokeWidth={width * 0.36} />}
      <polyline {...line} stroke={colours.sand} style={outline(0.18)} strokeDasharray="1.2 1.2" />
    </>
  );
}

/** `id` is the one given to the patterns of the drawing. */
export default function ElementShape({ element, id, isNear = false }: { element: MapElement; id: string; isNear?: boolean }) {
  if (isLine(element)) return <LineShape element={element} isNear={isNear} />;
  return (
    <g transform={`translate(${element.x} ${element.y}) rotate(${element.angle})`}>
      <AreaShape element={element} id={id} isNear={isNear} />
    </g>
  );
}
