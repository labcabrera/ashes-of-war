/**
 * What the computer needs to play a side: how it weighs things, and what it remembers while it thinks.
 */
import type { BattleRules, BattleView } from '../types.ts';
import type { Plan } from './plan.ts';
import type { Memory } from './average.ts';

export const LEVELS = ['easy', 'normal'] as const;
export type Level = (typeof LEVELS)[number];

/** How a plan for the whole side is compared with others. */
export interface PlanWeights {
  /** Places of each unit, and of each enemy in its answer, that are compared. */
  places: number;
  answers: number;
  /** What the answer of the enemy counts, over the threat. */
  answer: number;
  /** What the shots of the next turn count. */
  next: number;
  /** What stopping a target counts, by what it could do in its next turn. */
  danger: number;
  /** What the enemies that are still to be deployed count, at the places where they could be. */
  guess: number;
  /** What the rest of a place counts: coming closer, cover, command and room. */
  position: number;
}

/** Values of src/data/opponent.json. Scores are points of cost. */
export interface Weights {
  /** Share of the cost of a unit that losing all its organisation is worth. */
  organisation: number;
  /** Share of the cost that is only won by destroying it, and not by its hit points. */
  finish: number;
  /** Cost that a point of the battle is worth. */
  objective: number;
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
  /** Without it, each unit decides by itself. */
  plan?: PlanWeights;
}

export interface Mind {
  view: BattleView;
  rules: BattleRules;
  weights: Weights;
  /** What each enemy could take in its next turn, when stopping it matters. */
  dangers?: ReadonlyMap<string, number>;
  /** Averages of shots already calculated. */
  memory: Memory;
  /** Places already looked at, by everything that they depend on. */
  places: Map<string, unknown>;
  /** The plan of the turn. */
  plans: Map<string, Plan>;
}
