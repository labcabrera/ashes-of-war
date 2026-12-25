import { describe, expect, it } from 'vitest';
import { arcsOf } from '../../../src/domain/battle/arcs';
import { GRENADIERS, PAK, rules, scene, STUG, TIGER, unit } from './helpers';

const KV1 = 'soviet-union-kv-1-1941';
const arcs = (unitId: string, extra = {}) => arcsOf({ ...unit(scene('combat', [{ unitId, side: 0, at: { x: 20, y: 20 }, angle: 30 }]), '0-1'), ...extra }, rules)
  .map(({ angle, span, hasGun }) => [span, span === 360 ? undefined : angle, hasGun]);

describe('where the weapons of a unit can fire', () => {
  it('is every direction for infantry', () => {
    expect(arcs(GRENADIERS).map(([span]) => span)).toEqual([360]);
  });

  it('is the front for guns and for vehicles without a turret', () => {
    expect(arcs(PAK)).toEqual([[90, 30, true]]);
    expect(arcs(STUG)).toContainEqual([90, 30, true]);
    expect(arcs(STUG)).not.toContainEqual([360, undefined, true]);
  });

  it('tells apart the turret and the machine gun of the hull', () => {
    expect(arcs(TIGER)).toEqual([[360, undefined, true], [90, 30, false]]);
  });

  it('is only the opposite side for what is at the other end of a turret that has fired', () => {
    expect(arcs(KV1)).toEqual([[360, undefined, true], [90, 30, false]]);
    // The gun has fired to the right: the machine gun behind can only fire to the left.
    expect(arcs(KV1, { turret: { end: 'front', angle: 0 } })).toContainEqual([90, 180, false]);
    expect(arcs(KV1, { turret: { end: 'rear', angle: 0 } })).toContainEqual([90, 180, true]);
  });
});
