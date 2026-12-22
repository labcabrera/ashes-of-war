/**
 * Army lists as they are saved: a flat list of nodes linked by `parentId`.
 */
import type { FactionId, ResourceKey } from '../types.ts';

export type ArmyNodeKind = 'army' | 'company' | 'platoon' | 'section' | 'unit';
export type FormationKind = Exclude<ArmyNodeKind, 'army' | 'unit'>;

/** An organizational element or a group of equal units. */
export interface ArmyNode {
  id: string;
  kind: ArmyNodeKind;
  label: string;
  /** The army node is the only element without a parent. */
  parentId: string | null;
  /** Company type followed by a node of kind `company`. */
  companyTypeId?: string;
  /** Defined only for nodes of kind `unit`. */
  unitId?: string;
  /** Defined only for nodes of kind `unit`. */
  quantity?: number;
  /** Slot of the company type that a node of kind `unit` fills. */
  slotId?: string;
}

export interface Army {
  id: string;
  name: string;
  armyTypeId: string;
  faction?: FactionId;
  pointBudget?: number;
  /** Year the list is set in; it limits the units on offer. */
  year?: number;
  /** Ruleset in use when the list was last edited. */
  rulesetVersion?: string;
  nodes: ArmyNode[];
  savedAt: string;
}

export interface ArmyBudget {
  totalPoints: number;
  spentPoints: number;
  pointsExceeded: boolean;
  resources: Array<{ key: ResourceKey; spent: number; max: number; exceeded: boolean }>;
}
