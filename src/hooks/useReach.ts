/**
 * useReach - where a unit can go at a pace. It takes a while, so it is kept until the battle, the unit or the pace change.
 */
import { useMemo } from 'react';
import { battleRules } from '../data/battle';
import type { Placed } from '../domain/battle/field';
import { reachOf, type Reach } from '../domain/battle/reach';
import type { Battle } from '../domain/battle/types';
import type { Pace } from '../domain/types';

export function useReach(battle: Battle, unit: Placed | undefined, pace: Pace | undefined): Reach | undefined {
  return useMemo(() => (unit && pace ? reachOf(battle, battleRules, unit, pace) : undefined), [battle, unit, pace]);
}
