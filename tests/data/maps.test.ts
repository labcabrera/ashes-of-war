import { expect, it } from 'vitest';
import { presetMaps, terrainRules } from '../../src/data/maps';
import { overlap } from '../../src/domain/map/geometry';
import { mapSchema, terrainRulesSchema } from '../../src/domain/map/schema';
import { COVERS, MOVEMENT_CLASSES, TERRAIN_KINDS } from '../../src/domain/map/types';
import i18n from '../../src/i18n';

const untranslated = (keys: string[]) => keys.filter((key) => ['en', 'es'].some((lng) => !i18n.exists(key, { lng, fallbackLng: [] })));

it('has the effects and the names of every kind of terrain', () => {
  expect(terrainRulesSchema.safeParse(terrainRules).success).toBe(true);
  expect(untranslated([
    ...TERRAIN_KINDS.map((kind) => `maps.kinds.${kind}`),
    ...MOVEMENT_CLASSES.map((movement) => `maps.movement.${movement}`),
    ...COVERS.map((cover) => `maps.cover.${cover}`),
  ])).toEqual([]);
});

it('has at least four ready-made maps that can be used', () => {
  expect(presetMaps.length).toBeGreaterThanOrEqual(4);
  for (const map of presetMaps) {
    const result = mapSchema.safeParse({ ...map, name: map.id, savedAt: '' });
    expect(result.error?.issues ?? [], map.id).toEqual([]);
    expect(overlap(...map.zones), map.id).toBe(false);
  }
  expect(presetMaps.some(({ zones: [a, b] }) => a.width * a.height !== b.width * b.height)).toBe(true);
  expect(untranslated(presetMaps.flatMap(({ id }) => [`maps.presets.${id}.name`, `maps.presets.${id}.description`]))).toEqual([]);
});
