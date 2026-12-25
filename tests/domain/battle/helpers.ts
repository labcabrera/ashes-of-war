import { battleRules as rules } from '../../../src/data/battle';
import { createBattle } from '../../../src/domain/battle/force';
import { RollNeeded, type RollRequest } from '../../../src/domain/battle/dice';
import { follows, followsWith } from '../../../src/domain/battle/orders';
import { isRefusal, type Battle, type BattleUnit, type Order, type Phase } from '../../../src/domain/battle/types';
import { createMap } from '../../../src/domain/map/edit';
import type { MapElement } from '../../../src/domain/map/types';
import type { CompanyType } from '../../../src/domain/types';

export { rules };
/** Its lists have no companies, so nobody has the HQ ability unless a test gives it. */
export const catalogue = { units: rules.units, companies: new Map<string, CompanyType>() };

export const listOf = (...unitIds: Array<string | [string, number]>) => ({
  name: 'List',
  nodes: unitIds.map((entry, index) => {
    const [unitId, quantity] = typeof entry === 'string' ? [entry, 1] : entry;
    return { id: String(index), kind: 'unit' as const, label: '', parentId: null, unitId, quantity };
  }),
});

export const [T34, TIGER, PANZER, SHERMAN] = ['soviet-union-t-34-76-1942', 'german-tiger-i', 'german-panzer-iv-g', 'united-states-m4-sherman'] as const;
export const [GRENADIERS, RIFLES, PAK, STUG] = ['german-wehrmacht-grenadier-squad', 'soviet-union-rifle-squad', 'german-7.5-cm-pak-40', 'german-stug-iii-g'] as const;

export type Piece = Partial<BattleUnit> & { unitId: string; side: 0 | 1; at: { x: number; y: number } };

/** A battle in progress with the units given, named "0-1", "1-1"... Side 0 plays. */
export function scene(phase: Phase, pieces: Piece[], elements: MapElement[] = [], dice = 1): Battle {
  const ids = (side: 0 | 1) => pieces.filter((piece) => piece.side === side).map(({ unitId }) => unitId);
  const map = { ...createMap({ name: 'Test', width: 72, height: 48 }), elements };
  const battle = createBattle({ id: 'b', map, armies: [listOf(...ids(0)), listOf(...ids(1))], dice, rulesetVersion: '1' }, catalogue);
  const pending = [...pieces];
  const units = [0, 1].flatMap((side) => {
    const mine = pending.filter((piece) => piece.side === side);
    return battle.units.filter((unit) => unit.side === side)
      .map((unit) => {
        const index = mine.findIndex(({ unitId }) => unitId === unit.unitId);
        return { ...unit, angle: side === 0 ? 0 : 180, ...mine.splice(index, 1)[0] };
      });
  });
  return { ...battle, units, phase, playerTurn: 1 };
}

export function play(battle: Battle, ...orders: Order[]): Battle {
  return orders.reduce((current, order) => {
    const next = follows(current, order, rules);
    if (isRefusal(next)) throw new Error(`${order.type}: ${next.reason}`);
    return next;
  }, battle);
}

/** Follows an order with the dice that a player gives for each group. */
export function rollWith(battle: Battle, order: Order, answer: (roll: RollNeeded) => number[]) {
  const rolled: number[][] = [];
  const requests: RollRequest[] = [];
  for (;;) {
    const next = followsWith(battle, order, rules, rolled);
    if (!(next instanceof RollNeeded)) return { battle: next as Battle, requests };
    requests.push(next.request);
    rolled.push(answer(next));
  }
}

export const reasonFor = (battle: Battle, order: Order) => {
  const next = follows(battle, order, rules);
  return isRefusal(next) ? next.reason : undefined;
};

export const unit = (battle: Battle, id: string) => battle.units.find((candidate) => candidate.id === id)!;

/** The first state of the dice whose battle meets a condition. */
export function until(make: (dice: number) => Battle, condition: (battle: Battle) => boolean): Battle {
  for (let dice = 1; dice < 20000; dice += 1) {
    const battle = make(dice);
    if (condition(battle)) return battle;
  }
  throw new Error('No roll gives that result');
}
