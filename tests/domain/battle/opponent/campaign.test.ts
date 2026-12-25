import { describe, expect, it } from 'vitest';
import { campaignOf } from '../../../../src/domain/battle/opponent/campaign';
import { createMind, viewOf } from '../../../../src/domain/battle/opponent/decide';
import { controlOf } from '../../../../src/domain/battle/objectives';
import type { CampaignWeights, Mind } from '../../../../src/domain/battle/opponent/types';
import { opponentLevels } from '../../../../src/data/opponent';
import type { Battle, Objective } from '../../../../src/domain/battle/types';
import type { MapElement, Point } from '../../../../src/domain/map/types';
import { GRENADIERS, PANZER, RIFLES, rules, scene, type Piece } from '../helpers';

/** Without wear nor doubts, the points are those of the rules. */
const SURE: CampaignWeights = { keep: 0.6, later: 0.6, arrive: 1, effort: 0.01, wear: 0, worn: 0, range: 30, focus: 3, shaken: 0.5, trust: 1 };
const CENTRE: Objective = { id: '1', x: 36, y: 24 };
const near: Point = { x: 34, y: 24 };
const last = 2 * rules.values.turns;

function onPaper(pieces: Piece[], extra: Partial<Battle> = {}, elements: MapElement[] = []) {
  const battle = { ...scene('movement', pieces, elements), objectives: [CENTRE], ...extra };
  const view = viewOf({ ...battle, held: extra.held ?? battle.objectives.map((objective) => controlOf(battle, rules, objective)) });
  const mind: Mind = { ...createMind(rules, opponentLevels.normal), view };
  return campaignOf(mind, 0, { ...SURE });
}

describe('the battle on paper', () => {
  it('gives the points of the rules in the last turn', () => {
    const own: Piece = { unitId: GRENADIERS, side: 0, at: { x: 20, y: 24 } };
    const rival: Piece = { unitId: RIFLES, side: 1, at: { x: 40, y: 24 } };
    const arrive = new Map([['0-1', near]]);
    expect(onPaper([own], { playerTurn: last }).valueOf(arrive)).toBe(3);
    // One against one only takes the control away: 5 points.
    expect(onPaper([own, rival], { playerTurn: last }).valueOf(arrive)).toBe(5);
    expect(onPaper([own, rival], { playerTurn: last }).valueOf(new Map())).toBe(0);
    const two = [own, { ...own, at: { x: 20, y: 28 } }, rival];
    expect(onPaper(two, { playerTurn: last }).valueOf(new Map([...arrive, ['0-2', { x: 34, y: 27 }]]))).toBe(8);
  });

  it('goes on until the end with the points of each turn', () => {
    // Alone: 3 now, and 10 and 3 in its next turn.
    expect(onPaper([{ unitId: GRENADIERS, side: 0, at: near }], { playerTurn: last - 2 }).valueOf(new Map())).toBe(3 + 13);
    // The rival arrives in its turn and ties, so nobody scores the 10.
    const answered = onPaper([{ unitId: GRENADIERS, side: 0, at: near }, { unitId: RIFLES, side: 1, at: { x: 50, y: 24 } }], { playerTurn: last - 1 });
    expect(answered.valueOf(new Map())).toBe(3 - 5);
  });

  it('counts the turns by the real terrain', () => {
    const wall: MapElement = { id: 'r', kind: 'river', points: [{ x: 28, y: 0 }, { x: 28, y: 40 }], width: 3 };
    const unit: Piece = { unitId: PANZER, side: 0, at: { x: 20, y: 24 } };
    const turns = (elements: MapElement[]) => onPaper([unit], {}, elements).turnsFrom({ ...scene('movement', [unit]).units[0]! }, unit.at)[0]!;
    expect(turns([])).toBeGreaterThan(0.5);
    expect(turns([])).toBeLessThan(0.75);
    expect(turns([wall])).toBeGreaterThan(turns([]) + 1);
    expect(onPaper([unit]).turnsFrom(scene('movement', [unit]).units[0]!, near)).toEqual([0]);
  });

  it('is worth more without an enemy', () => {
    const pieces: Piece[] = [{ unitId: GRENADIERS, side: 0, at: { x: 20, y: 24 } }, { unitId: GRENADIERS, side: 1, at: { x: 52, y: 24 } }];
    const campaign = onPaper(pieces);
    expect(campaign.valueOf(new Map(), { without: '1-1' })).toBeGreaterThan(campaign.valueOf(new Map()));
  });
});
