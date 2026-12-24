/**
 * The cover of the target: the table gives it and the players can choose another one.
 */
import { describe, expect, it } from 'vitest';
import type { RollNeeded } from '../../../src/domain/battle/dice';
import { isPlaced, type Placed } from '../../../src/domain/battle/field';
import { coverChoices, weaponsOf } from '../../../src/domain/battle/fire';
import { followsWith } from '../../../src/domain/battle/orders';
import type { Battle, Cover, Order } from '../../../src/domain/battle/types';
import type { MapElement } from '../../../src/domain/map/types';
import { GRENADIERS, RIFLES, rollWith, rules, scene, T34, TIGER, unit } from './helpers';

const woods: MapElement = { id: 'w', kind: 'woods', x: 30, y: 20, width: 8, height: 8, angle: 0 };
const attack = (elements: MapElement[] = [], from = 10) =>
  scene('combat', [{ unitId: GRENADIERS, side: 0, at: { x: from, y: 20 } }, { unitId: RIFLES, side: 1, at: { x: 30, y: 20 } }], elements);
const squad = unit(attack(), '0-1');
const weaponLike = (text: string) => weaponsOf(squad, rules).findIndex(({ id }) => id.includes(text));
const [RIFLE, MACHINE_GUN] = [weaponLike('98k'), weaponLike('mg-34')];
const shoot = (weapon: number, cover?: Cover): Order =>
  ({ type: 'shoot', unit: '0-1', target: '1-1', weapon, profile: rules.weapons.get(weaponsOf(squad, rules)[weapon]!.id)!.profiles.find(({ id }) => id.startsWith('support'))!.id, ...(cover && { cover }) });
const first = (battle: Battle, order: Order) => (followsWith(battle, order, rules, []) as RollNeeded).request.dice[0]!;
const partOf = (battle: Battle, order: Order, key: string) => first(battle, order).parts!.find((part) => part.key === key)?.value;
const shotIn = (battle: Battle) => battle.log.find(({ type }) => type === 'shot');

describe('the chosen cover', () => {
  it('replaces that of the table, for better and for worse', () => {
    expect(partOf(attack(), shoot(RIFLE), 'open')).toBe(rules.values.open.infantry);
    expect(partOf(attack(), shoot(RIFLE, 'heavy'), 'cover')).toBe(rules.values.cover.heavy);
    expect(partOf(attack(), shoot(RIFLE, 'heavy'), 'open')).toBeUndefined();
    expect(partOf(attack([woods]), shoot(RIFLE), 'cover')).toBe(rules.values.cover.light);
    expect(partOf(attack([woods]), shoot(RIFLE, 'none'), 'cover')).toBeUndefined();
    expect(partOf(attack([woods]), shoot(RIFLE, 'none'), 'open')).toBe(rules.values.open.infantry);
  });

  it('is ignored in part by automatic fire, as any other', () => {
    expect(partOf(attack(), shoot(MACHINE_GUN), 'open')).toBe(rules.values.open.machineGun);
    expect(partOf(attack(), shoot(MACHINE_GUN, 'heavy'), 'cover')).toBeUndefined();
    expect(partOf(attack(), shoot(MACHINE_GUN, 'fortified'), 'cover')).toBe(-2);
  });

  it('decides the saves', () => {
    // Every shot hits, and every check gives a casualty.
    const resultFor = (kind: string, need = 0) => (kind === 'shot' || (kind === 'again' && need > 5) ? 6 : kind === 'again' ? 5 : 1);
    const kinds = (battle: Battle, cover?: Cover) => rollWith(battle, shoot(RIFLE, cover), ({ request }) => request.dice.map(({ need }) => resultFor(request.kind, need)))
      .requests.map(({ kind, dice }) => [kind, dice[0]?.need]);
    expect(kinds(attack()).map(([kind]) => kind)).not.toContain('save');
    expect(kinds(attack(), 'light')).toContainEqual(['save', rules.values.save.light]);
    expect(kinds(attack(), 'fortified')).toContainEqual(['save', rules.values.save.fortified]);
    expect(kinds(attack([woods]), 'none').map(([kind]) => kind)).not.toContain('save');
  });

  it('is in the log only when it is not that of the table', () => {
    const after = (battle: Battle, cover?: Cover) => shotIn(rollWith(battle, shoot(RIFLE, cover), ({ request }) => request.dice.map(() => 1)).battle);
    expect(after(attack([woods]), 'heavy')).toMatchObject({ cover: 'heavy' });
    expect(after(attack([woods]), 'light')).not.toHaveProperty('cover');
    expect(after(attack([woods]))).not.toHaveProperty('cover');
  });

  it('shows what each one would give', () => {
    const choices = (battle: Battle, weapon: number, target = unit(battle, '1-1')) => {
      const carried = rules.weapons.get(weaponsOf(squad, rules)[weapon]!.id)!;
      const profile = carried.profiles.find(({ id }) => id.startsWith('support'))!;
      expect(isPlaced(target)).toBe(true);
      return coverChoices(battle, rules, target as Placed, unit(battle, '0-1').at!, carried, profile);
    };
    expect(choices(attack(), RIFLE)).toEqual([
      { cover: 'none', modifier: 2, save: undefined }, { cover: 'light', modifier: -2, save: 3 },
      { cover: 'heavy', modifier: -4, save: 2 }, { cover: 'fortified', modifier: -6, save: 2 },
    ]);
    expect(choices(attack(), MACHINE_GUN).map(({ modifier }) => modifier)).toEqual([5, 0, 0, -2]);
    // At close range there is no save in any cover.
    expect(choices(attack([], 24), RIFLE).every(({ save }) => save === undefined)).toBe(true);
  });

  it('also protects vehicles, without saves', () => {
    const duel = scene('combat', [{ unitId: TIGER, side: 0, at: { x: 10, y: 20 } }, { unitId: T34, side: 1, at: { x: 40, y: 20 } }]);
    const order: Order = { type: 'shoot', unit: '0-1', target: '1-1', weapon: 0, profile: 'apcbc', cover: 'heavy' };
    expect(partOf(duel, order, 'cover')).toBe(rules.values.cover.heavy);
  });
});
