import { expect, it } from 'vitest';
import { noseOf } from '../../src/utils/unitNose';

const [width, height] = [3.2, 2.2];
const nose = { half: 0.8, length: 1.2 };

it.each(Array.from({ length: 24 }, (_, index) => index * 15))('grows from the frame and looks at %d degrees', (angle) => {
  const { path, tip } = noseOf(width, height, angle, nose);
  const radians = (angle * Math.PI) / 180;
  expect(Math.atan2(tip.y, tip.x)).toBeCloseTo(Math.atan2(Math.sin(radians), Math.cos(radians)));
  expect(Math.abs(tip.x) > width / 2 || Math.abs(tip.y) > height / 2).toBe(true);
  // It starts, ends and turns at the edge of the frame.
  const [first, , rest] = path.split('Q');
  const ends = [first!.slice(1), ...rest!.replace('Z', '').split('L').map((part, index) => (index === 0 ? part.split(' ').slice(2).join(' ') : part))];
  for (const end of ends) {
    const [x, y] = end.trim().split(' ').map(Number) as [number, number];
    expect(Math.max(Math.abs(x) / (width / 2), Math.abs(y) / (height / 2))).toBeCloseTo(1);
  }
});
