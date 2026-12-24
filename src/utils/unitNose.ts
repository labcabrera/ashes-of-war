/**
 * Point of the frame of a unit, which shows its facing. It grows from the frame itself, also at its corners, so both are one shape.
 */
import type { Point } from '../domain/map/types';

export interface Nose {
  /** Half of the frame that it takes, along it. */
  half: number;
  length: number;
}

/** A place of a frame around its centre, going clockwise from its first corner. */
function placeAt(distance: number, width: number, height: number): Point {
  const total = 2 * (width + height);
  const along = ((distance % total) + total) % total;
  if (along <= width) return { x: along - width / 2, y: -height / 2 };
  if (along <= width + height) return { x: width / 2, y: along - width - height / 2 };
  if (along <= 2 * width + height) return { x: 1.5 * width + height - along, y: height / 2 };
  return { x: -width / 2, y: 2 * width + 1.5 * height - along };
}

/** Its outline and the place of its tip, for a frame that does not turn. The angle is that of the facing, in degrees. */
export function noseOf(width: number, height: number, angle: number, { half, length }: Nose): { path: string; tip: Point } {
  const radians = (angle * Math.PI) / 180;
  const [dx, dy] = [Math.cos(radians), Math.sin(radians)];
  const reach = Math.min(width / 2 / Math.max(Math.abs(dx), 1e-9), height / 2 / Math.max(Math.abs(dy), 1e-9));
  const exit = { x: dx * reach, y: dy * reach };
  const tip = { x: dx * (reach + length), y: dy * (reach + length) };
  const isSide = width / 2 - Math.abs(exit.x) < 1e-6;
  const start = isSide
    ? (exit.x > 0 ? width + exit.y + height / 2 : 2 * width + 1.5 * height - exit.y)
    : (exit.y < 0 ? exit.x + width / 2 : 1.5 * width + height - exit.x);
  const [before, after] = [placeAt(start - half, width, height), placeAt(start + half, width, height)];
  // The sides are hollow, which makes the tip sharper.
  const bend = (base: Point) => ({ x: base.x * 0.4 + exit.x * 0.6 + dx * length * 0.25, y: base.y * 0.4 + exit.y * 0.6 + dy * length * 0.25 });
  const corners = [0, width, width + height, 2 * width + height, 2 * (width + height), 3 * width + 2 * height]
    .flatMap((corner) => [corner, corner - 2 * (width + height)])
    .filter((corner) => corner > start - half && corner < start + half);
  const text = ({ x, y }: Point) => `${x.toFixed(3)} ${y.toFixed(3)}`;
  const back = [...new Set(corners)].sort((a, b) => b - a).map((corner) => `L${text(placeAt(corner, width, height))}`).join('');
  return { path: `M${text(before)}Q${text(bend(before))} ${text(tip)}Q${text(bend(after))} ${text(after)}${back}Z`, tip };
}
