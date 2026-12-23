/**
 * Values of the battle, still a draft, and everything its rules need. The tests check them with their schema.
 */
import type { BattleRules, BattleValues } from '../domain/battle/types';
import battleJson from './battle.json';
import { unitsById, weaponsById } from './catalogue';
import { terrainRules } from './maps';

export const battleValues = battleJson as unknown as BattleValues;

export const battleRules: BattleRules = { values: battleValues, terrain: terrainRules, units: unitsById, weapons: weaponsById };
