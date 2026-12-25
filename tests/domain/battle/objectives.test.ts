import { describe, expect, it } from 'vitest';
import { objectiveLayouts } from '../../../src/data/objectives';
import objectivesJson from '../../../src/data/objectives.json';
import { presetMaps } from '../../../src/data/maps';
import { createBattle } from '../../../src/domain/battle/force';
import { controlOf, placeLayout, pointsOf } from '../../../src/domain/battle/objectives';
import { createMind, decide, viewOf } from '../../../src/domain/battle/opponent/decide';
import { opponentLevels } from '../../../src/data/opponent';
import { objectiveLayoutsSchema } from '../../../src/domain/battle/schema';
import { isRefusal, type Battle } from '../../../src/domain/battle/types';
import { follows } from '../../../src/domain/battle/orders';
import { createMap } from '../../../src/domain/map/edit';
import i18n from '../../../src/i18n';
import { catalogue, GRENADIERS, listOf, PANZER, play, RIFLES, rules, scene, T34, TIGER, unit, until, type Piece } from './helpers';

const CENTRE = { id: '1', x: 36, y: 24 };
const near = (x: number) => ({ x, y: 24 });
/** A battle with an objective at the centre, or with others. */
const field = (phase: Battle['phase'], pieces: Piece[], extra: Partial<Battle> = {}, dice = 1): Battle => {
  const battle = { ...scene(phase, pieces, [], dice), objectives: [CENTRE], ...extra };
  return { ...battle, held: battle.held ?? battle.objectives.map((objective) => controlOf(battle, rules, objective)) };
};
const scores = ({ log }: Battle) => log.flatMap((event) => (event.type === 'score' ? [[event.side, event.reason, event.points]] : []));

describe('layouts', () => {
  const sideways = { ...createMap({ name: 'Sideways', width: 72, height: 48 }), zones: [{ x: 0, y: 0, width: 10, height: 48 }, { x: 60, y: 0, width: 12, height: 48 }] as Battle['map']['zones'] };
  const maps = [...presetMaps, sideways];

  it('are valid and have their names', () => {
    expect(objectiveLayoutsSchema.safeParse(objectivesJson).error).toBeUndefined();
    for (const { id } of objectiveLayouts) for (const lng of ['en', 'es']) expect(i18n.exists(`battle.objectives.layouts.${id}`, { lng, fallbackLng: [] }), id).toBe(true);
  });

  it.each(objectiveLayouts)('$id is on the table and the same for both sides on every map', (layout) => {
    for (const map of maps) {
      const places = placeLayout(layout, map);
      expect(places).toHaveLength(layout.objectives.length);
      const isUpright = map.zones[0].width === map.width;
      const [first, second] = [...map.zones].sort((a, b) => a.y - b.y || a.x - b.x) as Battle['map']['zones'];
      const middle = isUpright ? (first.y + first.height + second.y) / 2 : (first.x + first.width + second.x) / 2;
      const centre = isUpright ? { x: map.width / 2, y: middle } : { x: middle, y: map.height / 2 };
      for (const { x, y } of places) {
        expect(x >= 0 && y >= 0 && x <= map.width && y <= map.height).toBe(true);
        // Half a turn leaves another one there.
        expect(places.some((other) => Math.abs(other.x - (2 * centre.x - x)) < 0.15 && Math.abs(other.y - (2 * centre.y - y)) < 0.15), `${map.id} ${x},${y}`).toBe(true);
      }
      expect(placeLayout(layout, { ...map, zones: [map.zones[1], map.zones[0]] })).toEqual(places);
    }
  });

  it('do not repeat a place when there is no room between the zones', () => {
    const map = { ...sideways, zones: [{ x: 0, y: 0, width: 40, height: 48 }, { x: 32, y: 0, width: 40, height: 48 }] as Battle['map']['zones'] };
    expect(placeLayout(objectiveLayouts.find(({ id }) => id === 'sectors')!, map)).toHaveLength(2);
  });
});

describe('control', () => {
  const control = (...pieces: Piece[]) => controlOf(scene('movement', pieces), rules, CENTRE);

  it('is of who has more units within 6 inches', () => {
    expect(control({ unitId: T34, side: 0, at: near(42) }, { unitId: TIGER, side: 1, at: near(42.1) })).toBe(0);
    expect(control({ unitId: T34, side: 0, at: near(42) }, { unitId: TIGER, side: 1, at: near(30) })).toBeNull();
    expect(control({ unitId: TIGER, side: 0, at: near(42) }, { unitId: RIFLES, side: 1, at: near(30) }, { unitId: RIFLES, side: 1, at: near(33) })).toBe(1);
    expect(control()).toBeNull();
  });

  it('does not count shaken, destroyed, fled nor undeployed units', () => {
    const rival: Piece = { unitId: RIFLES, side: 1, at: near(33) };
    for (const extra of [{ shaken: true }, { status: 'destroyed' }, { status: 'fled' }, { at: undefined }] as Array<Partial<Piece>>) {
      expect(control({ unitId: T34, side: 0, at: near(38), ...extra } as Piece, rival)).toBe(1);
    }
    expect(control({ unitId: T34, side: 0, at: near(38), disorder: 6 }, rival)).toBeNull();
  });
});

describe('points', () => {
  const far: Piece = { unitId: T34, side: 1, at: { x: 70, y: 2 } };

  it('are 3 at the end of the turn and 10 when the next command phase starts, only in its own turn', () => {
    const start = field('combat', [{ unitId: PANZER, side: 0, at: near(36) }, far]);
    const rival = play(start, { type: 'next' });
    expect(scores(rival)).toEqual([[0, 'hold', 3]]);
    const back = play(rival, { type: 'next' }, { type: 'next' }, { type: 'next' }, { type: 'next' });
    expect(back).toMatchObject({ active: 0, phase: 'command', playerTurn: 3 });
    expect(scores(back)).toEqual([[0, 'hold', 3], [0, 'command', 10]]);
    expect(pointsOf(back)).toEqual([13, 0]);
  });

  it('are for each objective', () => {
    const objectives = [CENTRE, { id: '2', x: 10, y: 24 }];
    const battle = play(field('combat', [{ unitId: PANZER, side: 0, at: near(36) }, { unitId: PANZER, side: 0, at: near(10) }, far], { objectives }), { type: 'next' });
    expect(battle.log).toContainEqual({ type: 'score', side: 0, points: 6, reason: 'hold', objectives: ['1', '2'] });
  });

  it('are 5 more for what the rival no longer controls, tied or taken', () => {
    const [own, rival]: [Piece, Piece] = [{ unitId: PANZER, side: 0, at: near(36) }, { unitId: RIFLES, side: 1, at: near(33) }];
    expect(scores(play(field('combat', [own, rival], { held: [1] }), { type: 'next' }))).toEqual([[0, 'contest', 5]]);
    expect(scores(play(field('combat', [own, { ...rival, at: near(20) }], { held: [1] }), { type: 'next' }))).toEqual([[0, 'hold', 3], [0, 'contest', 5]]);
    expect(scores(play(field('combat', [{ ...own, at: near(20) }, rival], { held: [1] }), { type: 'next' }))).toEqual([[1, 'command', 10]]);
    expect(scores(play(field('combat', [own, rival], { held: [null] }), { type: 'next' }))).toEqual([]);
  });

  it('of the command phase come before its morale', () => {
    const shaken = until((dice) => play(field('combat', [far, { unitId: GRENADIERS, side: 0, at: near(4) }, { unitId: RIFLES, side: 1, at: near(36), disorder: 6 }], {}, dice), { type: 'next' }), (battle) => unit(battle, '1-2').shaken);
    expect(scores(shaken)).toEqual([[1, 'command', 10]]);
    expect(controlOf(shaken, rules, CENTRE)).toBeNull();
  });

  it.each([[GRENADIERS, 1], [T34, 2], [TIGER, 3]] as const)('for the loss of %s are %i', (unitId, points) => {
    const fled = until((dice) => play(field('combat', [{ unitId: PANZER, side: 0, at: near(2) }, { unitId, side: 1, at: near(70), shaken: true, disorder: 6 }, far], {}, dice), { type: 'next' }), (battle) => unit(battle, '1-1').status === 'fled');
    expect(scores(fled)).toEqual([[0, 'destroyed', points]]);
  });
});

describe('end of a battle with objectives', () => {
  const pieces: Piece[] = [{ unitId: TIGER, side: 0, at: near(36) }, { unitId: T34, side: 1, at: near(70) }];

  it('comes after the chosen turns, and the points decide', () => {
    const battle = field('combat', pieces, { turns: 4, playerTurn: 8, active: 1 });
    expect(play(battle, { type: 'next' }).result).toEqual({ destroyed: [0, 0], points: [0, 0] });
    const ahead: Battle = { ...battle, log: [{ type: 'score', side: 1, points: 10, reason: 'command', objectives: ['1'] }] };
    expect(play(ahead, { type: 'next' }).result).toMatchObject({ points: [0, 10], winner: 1 });
    expect(play({ ...battle, playerTurn: 7, active: 0 }, { type: 'next' }).phase).toBe('command');
  });

  it('does not come when a side has no units: the other one goes on scoring', () => {
    const alone = field('combat', pieces.map((piece) => (piece.side === 1 ? { ...piece, status: 'destroyed' as const } : piece)), { turns: 3 });
    let battle = play(alone, { type: 'next' });
    expect(battle).toMatchObject({ active: 0, phase: 'command', playerTurn: 3 });
    while (battle.phase !== 'finished') battle = play(battle, { type: 'next' });
    expect(battle.playerTurn).toBe(6);
    expect(battle.result).toMatchObject({ points: [3 * 3 + 2 * 10, 0], winner: 0 });
  });

  it('comes at once when nobody has units', () => {
    const none = field('combat', pieces.map((piece) => ({ ...piece, status: 'destroyed' as const })));
    expect(play(none, { type: 'next' }).phase).toBe('finished');
  });
});

describe('the computer', () => {
  const ask = (battle: Battle) => decide(viewOf(battle), createMind(rules, opponentLevels.normal));

  it('goes to an objective that is free', () => {
    const wall = [{ id: 'w', kind: 'building' as const, x: 55, y: 24, width: 3, height: 40, angle: 0 }];
    const battle = { ...field('movement', [{ unitId: PANZER, side: 0, at: near(25) }, { unitId: T34, side: 1, at: near(68) }]) };
    const next = follows({ ...battle, map: { ...battle.map, elements: wall } }, ask({ ...battle, map: { ...battle.map, elements: wall } }), rules);
    expect(isRefusal(next)).toBe(false);
    expect(controlOf(next as Battle, rules, CENTRE)).toBe(0);
  });

  it('goes on moving to score when the rival has no units', () => {
    const battle = field('movement', [{ unitId: PANZER, side: 0, at: near(25) }, { unitId: T34, side: 1, at: near(68), status: 'destroyed' }]);
    expect(ask(battle)).toMatchObject({ type: 'move', unit: '0-1' });
  });

  it('plays whole battles with valid orders', () => {
    const list = listOf(PANZER, [GRENADIERS, 2]);
    const map = { ...presetMaps[0]!, name: 'x', savedAt: '' };
    let battle = createBattle({ id: 'b', map, armies: [list, list], layout: objectiveLayouts[0], turns: 3, dice: 5, rulesetVersion: '1' }, catalogue);
    const mind = createMind(rules, opponentLevels.normal);
    while (battle.phase !== 'finished') battle = play(battle, decide(viewOf(battle), mind));
    expect(battle.playerTurn).toBe(6);
    expect(battle.result!.points).toEqual(pointsOf(battle));
  }, 60_000);
});
