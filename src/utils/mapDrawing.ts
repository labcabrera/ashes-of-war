/**
 * Helpers to draw and name the elements of a map.
 */
import type { MapElement } from '../domain/map/types';

/** Thickness of an outline, in inches of the whole map. It stays the same on the screen when the map is zoomed. */
export const outline = (inches: number) => ({ strokeWidth: `calc(${inches}px / var(--map-zoom, 1))` });

/** Short strokes downhill, between the edge of a hill and its next contour. */
export function hachuresOf(width: number, height: number): string {
  const count = Math.max(12, Math.round((width + height) * 1.6));
  return Array.from({ length: count }, (_, index) => {
    const angle = (index * 2 * Math.PI) / count;
    const at = (share: number) => `${((width / 2) * share * Math.cos(angle)).toFixed(2)} ${((height / 2) * share * Math.sin(angle)).toFixed(2)}`;
    return `M${at(index % 2 ? 0.86 : 0.8)}L${at(0.96)}`;
  }).join('');
}

/** Irregular edge of a wood. It stays close to its ellipse, which is the one with the effect. */
export function outlineOf(width: number, height: number): string {
  const STEPS = 48;
  const points = Array.from({ length: STEPS }, (_, step) => {
    const angle = (step * 2 * Math.PI) / STEPS;
    const reach = 0.96 + 0.05 * Math.sin(angle * 11) + 0.03 * Math.cos(angle * 5);
    return `${((width / 2) * reach * Math.cos(angle)).toFixed(2)} ${((height / 2) * reach * Math.sin(angle)).toFixed(2)}`;
  });
  return `M${points.join('L')}Z`;
}

/** "Woods 2": the kind and its number among those of the same kind. */
export function namesOf(elements: MapElement[], t: (key: string) => string): Map<string, string> {
  const counts = new Map<string, number>();
  return new Map(
    elements.map(({ id, kind }) => {
      const count = (counts.get(kind) ?? 0) + 1;
      counts.set(kind, count);
      return [id, `${t(`maps.kinds.${kind}`)} ${count}`];
    }),
  );
}
