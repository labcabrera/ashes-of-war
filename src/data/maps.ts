/**
 * Effects of the terrain and ready-made maps. The tests check them with their schemas.
 */
import type { BattleMap, TerrainRules } from '../domain/map/types';
import terrainJson from './terrain.json';

export const terrainRules = terrainJson.kinds as TerrainRules;

/** Its name and description are in the translation files, under `maps.presets.<id>`. */
export type PresetMap = Omit<BattleMap, 'name' | 'savedAt'>;

export const presetMaps = Object.values(import.meta.glob<PresetMap>('./maps/*.json', { eager: true, import: 'default' }));
