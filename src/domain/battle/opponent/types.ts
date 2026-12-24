/**
 * What the computer needs to play a side: how it weighs things, and what it remembers while it thinks.
 */
import type { BattleRules, BattleView } from '../types.ts';
import type { Memory } from './average.ts';

export const LEVELS = ['easy', 'normal'] as const;
export type Level = (typeof LEVELS)[number];

/** Values of src/data/opponent.json. Scores are points of cost. */
export interface Weights {
  /** Share of the cost of a unit that losing all its organisation is worth. */
  organisation: number;
  /** Share of the cost that is only won by destroying it, and not by its hit points. */
  finish: number;
  /** What the shots of the next turn count, next to those of this one. */
  nextShot: number;
  /** What the shots that a place receives count. */
  threat: number;
  /** For each inch to the nearest enemy, by what the unit does best. */
  closer: { assault: number; support: number; command: number };
  /** For each level of cover against the nearest enemy, when none sees the place. */
  cover: number;
  /** For being in command. */
  command: number;
  /** For each friend that is too near. */
  crowding: number;
  /** What a place has to improve to go to it. */
  move: number;
  /** Share of the shots that a unit on watch expects to make. */
  watch: number;
  /** Share of the improvement of aiming that is expected, since anyone can move. */
  aim: number;
  /** Share of the value of a shot with scarce ammunition. */
  scarce: number;
  /** How much winning adds to the threat, and losing takes from it, at the end of the battle. 0 plays always the same. */
  posture: number;
  /** Chooses at random among the options that are this share of the best one, or better. 1 always takes the best one. */
  precision: number;
}

export interface Mind {
  view: BattleView;
  rules: BattleRules;
  weights: Weights;
  /** Averages of shots already calculated. */
  memory: Memory;
  /** Places already looked at, by everything that they depend on. */
  places: Map<string, unknown>;
}
