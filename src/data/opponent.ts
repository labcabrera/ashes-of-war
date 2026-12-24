/**
 * How each level of the computer weighs things, still a draft. The tests check it with its schema.
 */
import type { Level, Weights } from '../domain/battle/opponent/types';
import opponentJson from './opponent.json';

export const opponentLevels: Record<Level, Weights> = opponentJson.levels;
