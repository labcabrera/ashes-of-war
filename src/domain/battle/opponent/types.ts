/**
 * What the computer needs to play a side: how it weighs things, and what it remembers while it thinks.
 */
import type { BattleRules, BattleView } from '../types.ts';
import type { Atlas } from './campaign.ts';
import type { Memory } from './average.ts';

export const LEVELS = ['easy', 'normal', 'hard'] as const;
export type Level = (typeof LEVELS)[number];

/** How the rest of the battle is imagined. All of them are shares. */
export interface CampaignWeights {
  /** Chance of keeping an objective in the turn of the rival with one more unit. Each other one covers the same share of what is left. */
  keep: number;
  /** What an objective loses for each turn that a unit needs to arrive. */
  later: number;
  /** Chance of each unit of arriving, or of still going, where it would go in the next turns. */
  arrive: number;
  /** Points that leaving an objective has to improve. */
  effort: number;
  /** Share of the wear of the shots at a usual distance that is expected. */
  wear: number;
  /** What a unit that is shaken counts for the next turns. */
  shaken: number;
  /** What a unit without organisation loses of its strength. */
  worn: number;
  /** Inches up to which units shoot at each other. */
  range: number;
  /** How many times more a target that holds an objective is worth. */
  focus: number;
  /** What each turn counts, next to the previous one, since the more distant ones are less sure. */
  trust: number;
}

/** How the plans of the hard level are compared. */
export interface PlanWeights extends CampaignWeights {
  /** Places of each unit that are compared. */
  places: number;
  /** What the shots and the safety of a place count. */
  position: number;
  /** What a turn less to an objective is worth when those places are chosen. */
  hurry: number;
  /** What a turn less to the nearest objective is worth when units are deployed. */
  near: number;
  /** Share of what the shots of a plan could stop that is expected. 0 uses the usual wear. */
  shots: number;
  /** Share of the points that a target gives to the rival that stopping it is worth. */
  stakes: number;
  /** What a point of the battle is worth when the zone is chosen. */
  zone: number;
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
  /** Only the hard level has it. Without it, each unit decides by itself. */
  plan?: PlanWeights;
}

export interface Mind {
  view: BattleView;
  rules: BattleRules;
  weights: Weights;
  /** What stopping each enemy is worth, besides its cost. */
  dangers?: ReadonlyMap<string, number>;
  /** Averages of shots already calculated. */
  memory: Memory;
  /** Places already looked at, by everything that they depend on. */
  places: Map<string, unknown>;
  /** The ways to the objectives of each battle. */
  atlases: Map<string, Atlas>;
}

/** Whether the side is played with a plan. Battles saved without objectives have none. */
export const isPlanned = ({ weights, view }: Pick<Mind, 'weights' | 'view'>): boolean => weights.plan !== undefined && (view.objectives?.length ?? 0) > 0;
