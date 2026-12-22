import { describe, expect, it } from 'vitest';
import { terrainRules as rules } from '../../../src/data/maps';
import * as edit from '../../../src/domain/map/edit';
import { centreOf, overlap, terrainAt } from '../../../src/domain/map/geometry';
import { record, redo, startHistory, undo } from '../../../src/domain/map/history';
import { mapSchema } from '../../../src/domain/map/schema';
import { readMapsStore } from '../../../src/domain/map/store';
import type { AreaElement, BattleMap, LineElement, TerrainKind } from '../../../src/domain/map/types';

const empty = edit.createMap({ name: ' Test ', width: 72, height: 48 });
const withAll = (...kinds: TerrainKind[]) => kinds.reduce((map, kind) => edit.addElement(map, kind, { x: 36, y: 24 }, kind), empty);
const ids = (map: BattleMap) => map.elements.map(({ id }) => id);
const area = (map: BattleMap, id: string) => map.elements.find((element) => element.id === id) as AreaElement;
const line = (map: BattleMap, id: string) => map.elements.find((element) => element.id === id) as LineElement;

describe('terrain at a point', () => {
  it('is open ground without elements', () => {
    expect(terrainAt(empty, { x: 1, y: 1 }, rules)).toEqual({ movement: 'crossCountry', cover: 'none', blocksSight: false });
  });

  it('is a road on a bridge, and impassable in the rest of the river', () => {
    const map = withAll('river', 'bridge');
    expect(terrainAt(map, { x: 36, y: 24 }, rules).movement).toBe('road');
    expect(terrainAt(map, { x: 28, y: 24 }, rules).movement).toBe('impassable');
    expect(terrainAt(edit.reorderElement(map, 'bridge', 'back'), { x: 36, y: 24 }, rules).movement).toBe('impassable');
  });

  it('follows the angle of a building and the shape of a wood', () => {
    const map = edit.updateElement(withAll('building'), 'building', { width: 10, height: 2, angle: 90 });
    expect(terrainAt(map, { x: 36, y: 28 }, rules).blocksSight).toBe(true);
    expect(terrainAt(map, { x: 40, y: 24 }, rules).blocksSight).toBe(false);
    const wood = withAll('woods');
    expect(terrainAt(wood, { x: 40.5, y: 24 }, rules).cover).toBe('light');
    expect(terrainAt(wood, { x: 40.5, y: 27.5 }, rules).cover).toBe('none');
  });

  it('follows the bends of a road, which keeps the cover of a wood', () => {
    let map = edit.movePoint(edit.addPoint(withAll('road'), 'road', 0), 'road', 1, { x: 36, y: 34 });
    expect(line(map, 'road').points).toEqual([{ x: 24, y: 24 }, { x: 36, y: 34 }, { x: 48, y: 24 }]);
    expect(terrainAt(map, { x: 36, y: 33 }, rules).movement).toBe('road');
    expect(terrainAt(map, { x: 36, y: 24 }, rules).movement).toBe('crossCountry');
    map = edit.reorderElement(edit.addElement(map, 'woods', { x: 36, y: 33 }, 'woods'), 'road', 'front');
    expect(terrainAt(map, { x: 36, y: 33 }, rules)).toEqual({ movement: 'road', cover: 'light', blocksSight: true });
  });
});

describe('changes of a map', () => {
  it('starts with the zones along the long edges', () => {
    expect(empty).toMatchObject({ name: 'Test', zones: [{ x: 0, y: 0, width: 72, height: 12 }, { x: 0, y: 36, width: 72, height: 12 }] });
    expect(edit.createMap({ name: 'Tall', width: 500, height: 24 }).width).toBe(120);
    expect(edit.createMap({ name: 'Tall', width: 30, height: 60 }).zones[1]).toEqual({ x: 18, y: 0, width: 12, height: 60 });
  });

  it('keeps the centre of every element on the table', () => {
    const map = withAll('woods', 'road');
    expect(area(edit.moveElement(map, 'woods', { x: -90, y: 3 }), 'woods')).toMatchObject({ x: 0, y: 27 });
    expect(centreOf(line(edit.moveElement(map, 'road', { x: 90, y: 0 }), 'road'))).toEqual({ x: 72, y: 24 });
    const smaller = edit.changeSettings(edit.moveElement(map, 'woods', { x: 36, y: 24 }), { width: 40, height: 30 });
    expect(area(smaller, 'woods')).toMatchObject({ x: 40, y: 30 });
    expect(smaller.zones[1]).toEqual({ x: 0, y: 18, width: 40, height: 12 });
    expect(mapSchema.safeParse(smaller).success).toBe(true);
  });

  it('changes sizes, angles and points inside their limits', () => {
    const map = withAll('woods', 'river');
    expect(area(edit.updateElement(map, 'woods', { width: 0, angle: -30 }), 'woods')).toMatchObject({ width: 1, height: 8, angle: 330 });
    expect(line(edit.updateElement(map, 'river', { width: 99 }), 'river').width).toBe(24);
    expect(line(edit.deletePoint(map, 'river', 0), 'river').points).toHaveLength(2);
    expect(line(edit.deletePoint(edit.addPoint(map, 'river', 0), 'river', 0), 'river').points[0]).toEqual({ x: 36, y: 24 });
  });

  it('keeps only the effects that differ from the kind', () => {
    const sparse = edit.setEffects(withAll('woods', 'hill'), 'woods', { blocksSight: false }, rules);
    expect(sparse.elements.map(({ effects }) => effects)).toEqual([{ blocksSight: false }, undefined]);
    expect(area(edit.setEffects(sparse, 'woods', { blocksSight: true }, rules), 'woods')).not.toHaveProperty('effects');
    expect(area(edit.setEffects(sparse, 'woods', undefined, rules), 'woods')).not.toHaveProperty('effects');
  });

  it('copies, orders and deletes elements', () => {
    const map = withAll('woods', 'hill', 'wall');
    expect(ids(edit.reorderElement(map, 'woods', 'front'))).toEqual(['hill', 'wall', 'woods']);
    expect(ids(edit.reorderElement(map, 'woods', 'forward'))).toEqual(['hill', 'woods', 'wall']);
    expect(ids(edit.reorderElement(map, 'wall', 'back'))).toEqual(['wall', 'woods', 'hill']);
    expect(edit.reorderElement(map, 'woods', 'backward')).toBe(map);
    expect(area(edit.duplicateElement(map, 'woods', 'copy'), 'copy')).toMatchObject({ x: 38, y: 26, width: 10 });
    expect(ids(edit.deleteElement(map, 'hill'))).toEqual(['woods', 'wall']);
  });

  it('keeps the zones on the table, and lets them overlap', () => {
    const map = edit.setZone(empty, 1, { y: 5, height: 2 });
    expect(map.zones[1]).toEqual({ x: 0, y: 5, width: 72, height: 6 });
    expect(overlap(...map.zones)).toBe(true);
    expect(overlap(...empty.zones)).toBe(false);
  });

  it('undoes and redoes, with the element in its place', () => {
    const map = edit.setEffects(withAll('woods', 'hill'), 'woods', { cover: 'heavy' }, rules);
    const deleted = record(startHistory(map), edit.deleteElement(map, 'woods'));
    expect(undo(deleted).present).toEqual(map);
    expect(ids(redo(undo(deleted)).present)).toEqual(['hill']);
    expect(record(deleted, { ...deleted.present })).toBe(deleted);
    expect(undo(startHistory(map)).present).toBe(map);
  });
});

describe('stored maps', () => {
  const good = withAll('woods', 'road', 'building');
  const read = (...maps: unknown[]) => readMapsStore({ _version: 1, maps });

  it('reads what it writes, without unknown fields', () => {
    expect(read(JSON.parse(JSON.stringify({ ...good, other: 1 })))).toEqual({ _version: 1, maps: [good] });
  });

  it.each([
    ['a size out of limits', { ...good, width: 500 }],
    ['repeated ids', { ...good, elements: [good.elements[0], good.elements[0]] }],
    ['a number that is not one', { ...good, elements: [{ ...good.elements[0], x: null }] }],
    ['an unknown kind', { ...good, elements: [{ ...good.elements[0], kind: 'volcano' }] }],
    ['an element outside', { ...good, elements: [{ ...good.elements[0], y: 60 }] }],
    ['a zone outside', { ...good, zones: [good.zones[0], { ...good.zones[1], y: 47 }] }],
    ['too many elements', { ...good, elements: Array.from({ length: 301 }, (_, i) => ({ ...good.elements[0], id: String(i) })) }],
  ])('keeps apart a map with %s', (_, damaged) => {
    expect(read(damaged, good)).toEqual({ _version: 1, maps: [good], unreadable: [damaged] });
  });

  it('does not take other data for maps', () => {
    for (const raw of [null, 3, [], { _version: 2, maps: [] }, { _version: 5, armies: [] }, { _version: 1 }]) {
      expect(readMapsStore(raw)).toBeUndefined();
    }
  });
});
