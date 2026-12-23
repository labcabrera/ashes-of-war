/**
 * Army lists as they are saved: a flat list of nodes linked by `parentId`, as in
 * army > company > group (any depth) > unit.
 */
import type { CompanyType, FactionId, ResourceKey, Unit } from '../types.ts';

export type ArmyNodeKind = 'army' | 'company' | 'group' | 'unit';

/** An organizational element or a group of equal units. */
export interface ArmyNode {
  id: string;
  kind: ArmyNodeKind;
  /** Name given by the user. May be empty, except for the army. */
  label: string;
  /** The army node is the only element without a parent. */
  parentId: string | null;
  /** Company type followed by a node of kind `company`. Without one it is a free company. */
  companyTypeId?: string;
  /** Rule of the company type that a node of kind `group` or `unit` fulfils. */
  slotId?: string;
  /** Defined only for nodes of kind `unit`. */
  unitId?: string;
  /** Defined only for nodes of kind `unit`. Always 1 in a slot. */
  quantity?: number;
}

/** A free list is a plain list of units: it has a single company, which is free. */
export type ArmyMode = 'free' | 'companies';

export interface Army {
  id: string;
  name: string;
  /** Name of the player who uses the list. */
  player?: string;
  mode: ArmyMode;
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

export interface Catalogue {
  units: ReadonlyMap<string, Unit>;
  companies: ReadonlyMap<string, CompanyType>;
}
