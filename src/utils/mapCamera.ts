/**
 * Part of a map that is seen in its frame: a centre, in inches, and how many times larger than the whole map it is.
 */
import type { Point } from '../domain/map/types';

export interface Size {
  width: number;
  height: number;
}
export interface Area extends Point, Size {}

export interface Camera extends Point {
  zoom: number;
}

export const MAX_ZOOM = 8;

const between = (value: number, a: number, b: number) => Math.min(Math.max(value, Math.min(a, b)), Math.max(a, b));

export const wholeOf = ({ x, y, width, height }: Area): Camera => ({ x: x + width / 2, y: y + height / 2, zoom: 1 });

/** Inches of the map in each pixel of the frame. */
export const inchesPerPixel = ({ zoom }: Pick<Camera, 'zoom'>, area: Size, frame: Size) =>
  Math.max(area.width / frame.width, area.height / frame.height) / zoom;

/** What is seen, in inches. It has the proportions of the frame, so there can be more than the map. */
export function viewOf(camera: Camera, area: Size, frame: Size): Area {
  const inches = inchesPerPixel(camera, area, frame);
  const [width, height] = [frame.width * inches, frame.height * inches];
  return { x: camera.x - width / 2, y: camera.y - height / 2, width, height };
}

/**
 * Keeps the map in sight. The whole map is never cut. Larger, any place of it can be taken to the middle of the frame, so that what
 * is at its edges can be seen beside what is drawn over the frame.
 */
export function settle(camera: Camera, area: Area, frame: Size): Camera {
  const zoom = between(camera.zoom, 1, MAX_ZOOM);
  const { width, height } = zoom === 1 ? viewOf({ ...camera, zoom }, area, frame) : { width: 0, height: 0 };
  return {
    x: between(camera.x, area.x + width / 2, area.x + area.width - width / 2),
    y: between(camera.y, area.y + height / 2, area.y + area.height - height / 2),
    zoom,
  };
}

/** Zooms around a point of the map, which stays in its place of the frame. */
export function zoomAt(camera: Camera, factor: number, at: Point, area: Area, frame: Size): Camera {
  const zoom = between(camera.zoom * factor, 1, MAX_ZOOM);
  const share = camera.zoom / zoom;
  return settle({ x: at.x + (camera.x - at.x) * share, y: at.y + (camera.y - at.y) * share, zoom }, area, frame);
}
