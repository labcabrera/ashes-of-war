/**
 * State of a battle, orders of the players and events that explain what happened. Distances are in inches.
 */
import type { Level } from './opponent/types.ts';
import type { BattleMap, Point, TerrainEffects, TerrainKind, TerrainRules } from '../map/types.ts';
import type { CommandPost } from '../schema/organisation.ts';
import type { Facing, Pace, Unit, Weapon } from '../types.ts';

export type Side = 0 | 1;
export const PHASES = ['initiative', 'zone', 'deployment', 'command', 'movement', 'actions', 'combat', 'finished'] as const;
export type Phase = (typeof PHASES)[number];
export const ACTIONS = ['aim', 'watch', 'digIn', 'reorganise'] as const;
export type Action = (typeof ACTIONS)[number];

export type Cover = TerrainEffects['cover'];
interface Size { width: number; height: number }

/** Values of src/data/battle.json. */
export interface BattleValues {
  /** Turns of each player, and those that can be chosen. */
  turns: number;
  turnOptions: number[];
  /** Range in inches, and points for each objective: at the start of the command phase, at the end of the turn, and for taking its control from the rival. */
  objectives: { range: number; command: number; hold: number; contest: number };
  /** Points for destroying a unit, by its cost. */
  destroyed: { low: { upTo: number; points: number }; medium: { upTo: number; points: number }; high: { points: number } };
  /** Differences below this share of the larger force are a draw. Only in battles saved without objectives. */
  drawShare: number;
  cover: Record<Cover, number>;
  /** How near the target an element on the line has to be to give cover. */
  coverDistance: number;
  pace: Record<'tactical' | 'cruise', number>;
  /** To hit infantry that dashed. */
  exposed: number;
  /** To hit infantry without cover, and with the automatic fire of a machine gun. Only the highest of these and `exposed` counts. */
  open: Record<'infantry' | 'machineGun', number>;
  /** Points of the modifier for cover that automatic fire ignores against infantry and crews. */
  automaticIgnoresCover: number;
  /** Points of organisation that a natural 1 costs in a check. */
  naturalOneDisorder: number;
  /** Points that a unit has to have lost before a check for a natural 1 to be a casualty too. */
  casualtyDisorder: number;
  /** Result that avoids a casualty in each cover, how much harder explosives make it, and distance up to which there is none. */
  save: Record<Exclude<Cover, 'none'> | 'explosive' | 'closeRange', number>;
  /** To hit with every weapon of a vehicle that fires its main gun and those that share its crew. */
  fullFire: number;
  raised: number;
  aim: number;
  /** Chosen by the players, since the maps have no smoke or dust. */
  smoke: Record<'light' | 'heavy', number>;
  watch: number;
  /** To hit, for each number of points of organisation lost. */
  disorder: number[];
  dashDisorder: number;
  frontArc: number;
  maxMargin: number;
  /** Reduction of the penetration by the angle of the impact, in degrees. */
  angles: Array<{ upTo: number; modifier: number }>;
  /** Points of organisation lost for each recovery die, rounding up. */
  recoveryPoints: number;
  /** Added to the recovery dice of a unit in command. */
  commandRecovery: number;
  /** Inches at which an HQ has others in command. That of a company has the second one when its unit has a radio. */
  commandRange: { normal: number; radio: number };
  /** Added to the die of penetration. */
  penetrationDie: number;
  /** Totals up to which damage is superficial and normal, and what each kind takes. Normal damage rolls a D3 with a bonus, and critical damage a D6 with another. */
  damage: {
    superficial: { upTo: number; hitPoints: number; disorder: number };
    normal: { upTo: number; bonus: number; disorder: number };
    critical: { bonus: number; disorder: number };
  };
  moraleDistance: number;
  jamFailures: number;
  /** A light weapon is a machine gun with a profile that reaches both. */
  machineGun: { shots: number; range: number };
  wreck: TerrainEffects;
  sizes: Record<'infantry' | 'vehicle', Size>;
}

/** What the rules need to know besides the battle. */
export interface BattleRules {
  values: BattleValues;
  terrain: TerrainRules;
  units: ReadonlyMap<string, Unit>;
  weapons: ReadonlyMap<string, Weapon>;
}

export const MAX_DISORDER = 6;

/** `absent` units did not fit in their zone. */
export const UNIT_STATUSES = ['ready', 'destroyed', 'fled', 'absent'] as const;

export interface BattleUnit {
  id: string;
  unitId: string;
  side: Side;
  /** Tells apart the equal units of a side. */
  number?: number;
  /** The HQ ability, by its place in its company when the battle started. */
  command?: CommandPost;
  status: (typeof UNIT_STATUSES)[number];
  /** Undefined until it is deployed. */
  at?: Point;
  /** Degrees, clockwise. 0 faces the right edge. Infantry has no facing. */
  angle: number;
  hitPoints: number;
  /** Losses of the crew of a gun. */
  casualties: number;
  /** Points of organisation lost. */
  disorder: number;
  shaken: boolean;
  /** Reasons to check its morale in its next command phase. */
  bloodied: boolean;
  alarmed: boolean;
  /** Pace of its last turn with the word, until its next one starts. Undefined when it did not move. */
  pace?: Pace;
  previousPace?: Pace;
  /** Recovery rolls that failed this turn. */
  failedRecovery: number;
  action?: Action;
  /** Player turn in which its aim counts. */
  aimTurn?: number;
  watching: boolean;
  dugIn: boolean;
  /** Positions, in the list of weapons of the unit, of those that shot this turn. */
  fired: number[];
  /** What the crew of a vehicle with a main gun fires this turn, once it is decided. */
  fire?: 'main' | 'crew' | 'full';
  /** Where the first weapon of the turret that shot this turn pointed, and the end of the turret where it is. */
  turret?: { end: 'front' | 'rear'; angle: number };
  /** Shots made with scarce ammunition, by weapon and profile. */
  used: Record<string, number>;
  /** Last player turn in which each weapon cannot shoot, by its position. */
  jammed: Record<string, number>;
}

/** The computer as the player of a side. `isAway` while a person has taken it over, so that it can come back. */
export interface Computer {
  level: Level;
  isAway?: boolean;
}

export interface Force {
  name: string;
  player?: string;
  computer?: Computer;
  cost: number;
}

/** Units on watch that can shoot before anything else happens. */
export interface Reaction {
  target: string;
  watchers: Array<{ unit: string; at: Point }>;
}

/** A place that gives points to the side that controls it. */
export interface Objective extends Point {
  id: string;
}

/** Relative places, for any map: shares of half the front, and of the distance from the middle line to a zone. */
export interface ObjectiveLayout {
  id: string;
  objectives: Array<{ along: number; across: number }>;
}

export interface BattleResult {
  /** Points of each side. Battles saved before version 8 have none. */
  points?: [number, number];
  /** Cost destroyed by each side. */
  destroyed: [number, number];
  winner?: Side;
  conceded?: Side;
}

export interface Battle {
  id: string;
  map: BattleMap;
  forces: [Force, Force];
  units: BattleUnit[];
  /** Side with the initiative: it chooses its zone, deploys first and has the first turn. */
  first: Side;
  active: Side;
  /** Battles saved before version 8 have none, and are decided by the cost destroyed. */
  objectives?: Objective[];
  /** Who controlled each objective when the turn started. */
  held?: Array<Side | null>;
  /** Turns of each player. Without them, those of the rules. */
  turns?: number;
  phase: Phase;
  /** Turns of a player already started, from 1. Both players share a round. */
  playerTurn: number;
  /** State of the dice: the same one gives the same rolls. */
  dice: number;
  /** Unit placed in this go of the deployment. It can be changed until it is confirmed. */
  deploying?: string;
  reaction?: Reaction;
  log: BattleEvent[];
  result?: BattleResult;
  rulesetVersion: string;
  savedAt: string;
}

/** What can be seen of a battle: everything, except the dice to come. Whatever only answers questions about a battle asks for this. */
export type BattleView = Omit<Battle, 'dice'>;

export type Order =
  | { type: 'place'; unit: string; at: Point; angle: number }
  /** Finds a place for one unit, or for the rest of both sides. */
  | { type: 'autoPlace'; unit?: string }
  | { type: 'placeAll' }
  | { type: 'chooseZone'; zone: Side }
  | { type: 'move'; unit: string; pace: Pace; path: Point[]; angle?: number }
  | { type: 'turn'; unit: string; angle: number }
  | { type: 'act'; unit: string; action: Action }
  | { type: 'shoot'; unit: string; weapon: number; profile: string; target: string; extras?: Extra[]; cover?: Cover; /** The vehicle fires everything this turn. */ isFull?: boolean }
  | { type: 'react'; unit: string; weapon: number; profile: string; extras?: Extra[]; cover?: Cover }
  | { type: 'pass' }
  | { type: 'next' }
  /** Without a side, it is the one that has to decide. */
  | { type: 'concede'; side?: Side };

export interface Modifier {
  key: 'ballistic' | 'distance' | 'cover' | 'pace' | 'disorder' | 'exposed' | 'open' | 'raised' | 'aim' | 'watch' | 'smoke' | 'fullFire';
  value: number;
  /** Added by the players, and not by the application. */
  isAdded?: boolean;
}

/** Modifiers of the rulebook that the players can add to a shot. */
export const EXTRAS = ['aim', 'raised', 'exposed', 'lightSmoke', 'heavySmoke'] as const;
export type Extra = (typeof EXTRAS)[number];

export type BattleEvent =
  /** Rolls of both sides. A tie is rolled again. */
  | { type: 'initiative'; side: Side; rolls: Array<[number, number]> }
  | { type: 'zone'; side: Side }
  | { type: 'turn'; side: Side; turn: number }
  | { type: 'morale'; unit: string; roll: number; need: number; result: 'steady' | 'shaken' | 'fled' }
  | { type: 'recover'; unit: string; rolls: number[]; need: number; recovered: number; /** Unit that has it in command. */ command?: string }
  | { type: 'move'; unit: string; pace: Pace; distance: number }
  | { type: 'action'; unit: string; action: Action }
  | {
      type: 'shot';
      unit: string;
      target: string;
      weapon: string;
      profile: string;
      distance: number;
      modifiers: Modifier[];
      /** Only when the players have chosen another one than that of the table. */
      cover?: Cover;
      toHit: number;
      /** Each shot with its dice: sixes are rolled again. */
      rolls: number[][];
      hits: number;
    }
  | { type: 'jam'; unit: string; weapon: string }
  | {
      type: 'armour';
      target: string;
      facing: Facing;
      penetration: number;
      angle: number;
      margin: number;
      armour: number;
      /** Die of penetration and what is added to it. Without armour, and in battles saved before version 4, there is none. */
      die?: { roll: number; modifier: number };
      /** Only when it penetrates. Battles saved before version 9 have no `disorder`, which was always 1, and `destroys` in their critical hits. */
      damage?: { roll: number; total: number; lost: number; disorder?: number; isCritical?: true; destroys?: true };
      /** Resilience check when it does not. */
      check?: { roll: number; need: number };
    }
  | { type: 'light'; target: string; lost: number }
  | {
      type: 'check';
      target: string;
      rolls: number[];
      suppression: number;
      need: number;
      disorder: number;
      casualties: number;
      /** Only when cover could avoid some casualty. */
      saves?: { rolls: number[]; need: number };
    }
  | { type: 'lost'; unit: string }
  /** `command` and `hold` are for controlling some objectives, `contest` for taking them from the rival, and `destroyed` for a unit. */
  | { type: 'score'; side: Side; points: number; reason: 'command' | 'hold' | 'contest'; objectives: string[] }
  | { type: 'score'; side: Side; points: number; reason: 'destroyed'; unit: string }
  | { type: 'end' };

/** Why something cannot be done. The interface has a text for each one. */
export const REASONS = [
  'phase', 'side', 'reaction', 'unit', 'moved', 'acted', 'fired', 'shaken', 'disordered', 'immobile', 'dashStart', 'path', 'closer', 'occupied', 'impassable', 'zone',
  'unplaced', 'deployed', 'mustStay', 'infantryOnly', 'nothingToRecover', 'dashed', 'jammed', 'ammunition', 'arc', 'sight', 'profile', 'harmless', 'notWatching', 'outOfReach', 'crew', 'turret',
] as const;
export type ReasonKey = (typeof REASONS)[number];

export interface Refusal {
  reason: ReasonKey;
  /** What blocks the sight. */
  by?: TerrainKind;
}

export const isRefusal = (value: object): value is Refusal => 'reason' in value;
