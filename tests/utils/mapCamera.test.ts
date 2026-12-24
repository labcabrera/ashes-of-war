import { describe, expect, it } from 'vitest';
import { MAX_ZOOM, settle, viewOf, wholeOf, zoomAt, type Area, type Camera } from '../../src/utils/mapCamera';

const area: Area = { x: -1.5, y: -1.5, width: 75, height: 51 };
const frame = { width: 1900, height: 900 };
const whole = wholeOf(area);
/** Place of a point of the map in the frame, as a share of its size. */
const placeOf = (camera: Camera, { x, y }: { x: number; y: number }) => {
  const view = viewOf(camera, area, frame);
  return [(x - view.x) / view.width, (y - view.y) / view.height];
};

it('shows the whole map, in the middle and with the proportions of the frame', () => {
  const view = viewOf(whole, area, frame);
  expect(view.height).toBeCloseTo(51);
  expect(view.width / view.height).toBeCloseTo(1900 / 900);
  expect(view.x + view.width / 2).toBeCloseTo(36);
});

describe('zoom', () => {
  it.each([{ x: 36, y: 24 }, { x: 10, y: 5 }, { x: 70, y: 46 }])('leaves the point under the pointer where it was', (point) => {
    let camera = whole;
    for (let step = 0; step < 8; step += 1) {
      const next = zoomAt(camera, 1.25, point, area, frame);
      placeOf(next, point).forEach((value, index) => expect(value).toBeCloseTo(placeOf(camera, point)[index]!));
      camera = next;
    }
    expect(camera.zoom).toBeCloseTo(1.25 ** 8);
  });

  it('has limits, and returns to the whole map', () => {
    const near = zoomAt(whole, 1000, { x: 5, y: 5 }, area, frame);
    expect(near.zoom).toBe(MAX_ZOOM);
    expect(zoomAt(near, 0.0001, { x: 60, y: 40 }, area, frame)).toMatchObject({ zoom: 1, y: 24 });
  });
});

it('never lets the map out of sight', () => {
  for (const zoom of [1, 1.3, 2, 8]) {
    for (const [x, y] of [[-500, -500], [500, 500], [36, 900]] as const) {
      const view = viewOf(settle({ x, y, zoom }, area, frame), area, frame);
      for (const [start, size, from, room] of [[view.x, view.width, area.x, area.width], [view.y, view.height, area.y, area.height]] as const) {
        const seen = Math.min(start + size, from + room) - Math.max(start, from);
        // Whole without zoom, and otherwise up to the middle of the frame.
        expect(seen).toBeGreaterThanOrEqual(Math.min(size, room) * (zoom === 1 ? 1 : 0.5) - 0.001);
      }
    }
  }
});
