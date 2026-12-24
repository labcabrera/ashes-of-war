/**
 * Layouts of objectives, still a draft. Their names are in the translation files, under `battle.objectives.layouts.<id>`.
 */
import type { ObjectiveLayout } from '../domain/battle/types';
import objectivesJson from './objectives.json';

export const objectiveLayouts: ObjectiveLayout[] = objectivesJson.layouts;
