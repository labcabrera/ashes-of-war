/**
 * Every event, reason and state of a battle has its text in both languages, and units are told apart by their names.
 */
import { render, screen } from '@testing-library/react';
import { afterAll, describe, expect, it } from 'vitest';
import BattleLog from '../../src/components/battle/BattleLog';
import BattleUnits from '../../src/components/battle/BattleUnits';
import { ROLL_KINDS, ROLL_PARTS } from '../../src/domain/battle/dice';
import { ACTIONS, PHASES, REASONS, type BattleEvent } from '../../src/domain/battle/types';
import { DisplaySettingsProvider } from '../../src/hooks/useDisplaySettings';
import i18n from '../../src/i18n';
import { GRENADIERS, PAK, RIFLES, scene, T34, TIGER } from '../domain/battle/helpers';

const battle = scene('combat', [
  { unitId: TIGER, side: 0, at: { x: 10, y: 10 }, disorder: 2, shaken: true },
  { unitId: GRENADIERS, side: 0, at: { x: 20, y: 10 }, dugIn: true, watching: true },
  { unitId: GRENADIERS, side: 0, at: { x: 30, y: 10 }, pace: 'dash' },
  { unitId: PAK, side: 0, at: { x: 40, y: 10 }, casualties: 1 },
  { unitId: T34, side: 1, at: { x: 10, y: 40 }, status: 'destroyed' },
  { unitId: RIFLES, side: 1, at: { x: 20, y: 40 }, hitPoints: 2, aimTurn: 3 },
]);

const armour = { type: 'armour', target: '1-1', facing: 'side', penetration: 11, angle: -1, margin: 2, armour: 6 } as const;
/** One of each kind, and of each result. A new kind of event does not compile without its example. */
const examples: { [Type in BattleEvent['type']]: Array<Extract<BattleEvent, { type: Type }>> } = {
  initiative: [{ type: 'initiative', side: 1, rolls: [[3, 3], [2, 5]] }],
  zone: [{ type: 'zone', side: 1 }],
  turn: [{ type: 'turn', side: 1, turn: 2 }],
  morale: (['steady', 'shaken', 'fled'] as const).map((result) => ({ type: 'morale', unit: '0-1', roll: 3, need: 4, result })),
  recover: [{ type: 'recover', unit: '0-1', rolls: [2, 5], need: 4, recovered: 1 }, { type: 'recover', unit: '0-1', rolls: [2, 5], need: 2, recovered: 2, command: '0-2' }],
  move: (['tactical', 'cruise', 'dash'] as const).map((pace) => ({ type: 'move', unit: '0-2', pace, distance: 7.25 })),
  action: ACTIONS.map((action) => ({ type: 'action', unit: '0-2', action })),
  shot: [
    { type: 'shot', unit: '0-1', target: '1-1', weapon: 'german-kwk-36-l56', profile: 'apcbc', distance: 24, modifiers: [{ key: 'ballistic', value: 2 }, { key: 'cover', value: -4 }], toHit: 5, rolls: [[6, 3], [2]], hits: 1 },
    { type: 'shot', unit: '0-1', target: '1-1', weapon: 'gone', profile: 'gone', distance: 24, modifiers: [], toHit: 5, rolls: [[1]], hits: 0 },
    { type: 'shot', unit: '0-1', target: '1-1', weapon: 'gone', profile: 'gone', distance: 24, modifiers: [], cover: 'heavy', toHit: 5, rolls: [[1]], hits: 0 },
  ],
  jam: [{ type: 'jam', unit: '0-2', weapon: 'german-mg-34-42' }],
  armour: [
    { ...armour, damage: { roll: 4, total: 12, lost: 9 } },
    { ...armour, check: { roll: 2, need: 3 } },
    { ...armour, die: { roll: 5, modifier: -3 }, damage: { roll: 4, total: 9, lost: 6 } },
    { ...armour, die: { roll: 5, modifier: -3 }, damage: { roll: 4, total: 9, lost: 3, disorder: 2 } },
    { ...armour, die: { roll: 5, modifier: -3 }, damage: { roll: 4, total: 12, lost: 7, disorder: 3, isCritical: true } },
    { ...armour, die: { roll: 5, modifier: -3 }, damage: { roll: 4, total: 12, lost: 7, destroys: true } },
    { ...armour, die: { roll: 1, modifier: -3 }, check: { roll: 2, need: 3 } },
    { ...armour, check: { roll: 4, need: 3 } },
  ],
  light: [{ type: 'light', target: '1-1', lost: 2 }],
  check: [
    { type: 'check', target: '1-2', rolls: [1, 4], suppression: -2, need: 3, disorder: 2, casualties: 1 },
    ...[[3, 1], [3, 4], [1, 2]].map((rolls) => ({ type: 'check' as const, target: '1-2', rolls: [1, 1], suppression: 0, need: 3, disorder: 4, casualties: 1, saves: { rolls, need: 3 } })),
  ],
  lost: [{ type: 'lost', unit: '1-1' }],
  end: [{ type: 'end' }],
};

describe.each(['en', 'es'])('in %s', (language) => {
  afterAll(() => i18n.changeLanguage('en'));

  it('explains every event', async () => {
    await i18n.changeLanguage(language);
    const log = Object.values(examples).flat() as BattleEvent[];
    const { container } = render(<DisplaySettingsProvider><BattleLog battle={{ ...battle, log }} /></DisplaySettingsProvider>);
    const lines = [...container.querySelectorAll('li')].map((line) => line.textContent ?? '');
    expect(lines).toHaveLength(log.length);
    expect(lines.filter((line) => /battle\.\w|undefined|\{\{|NaN|\[object/.test(line))).toEqual([]);
    expect(new Set(lines).size).toBe(log.length);
    const shot = lines.find((line) => line.includes('6+3'))!;
    for (const part of ['Tiger I (A)', 'T-34', '24"', '-4']) expect(shot).toContain(part);
  });

  it('has a text for each reason, phase and state', () => {
    const missing = [
      ...REASONS.map((reason) => `reason.${reason}`),
      ...PHASES.map((phase) => `phase.${phase}`),
      ...ACTIONS.flatMap((action) => [`action.${action}`, `actionHelp.${action}`]),
      ...['ballistic', 'distance', 'cover', 'pace', 'disorder', 'exposed', 'open', 'raised', 'aim', 'watch', 'smoke'].flatMap((key) => [`modifier.${key}`, `modifierHelp.${key}`]),
      ...ROLL_KINDS.flatMap((kind) => [`roll.title.${kind}`, `roll.help.${kind}`]),
      ...ROLL_PARTS.flatMap((part) => [`roll.part.${part}`, `roll.partHelp.${part}`]),
    ].filter((key) => !i18n.exists(`battle.${key}`, { lng: language, fallbackLng: [] }));
    expect(missing).toEqual([]);
  });
});

it('turns the box of each unit with its arrow, with symbols', () => {
  const turned = { ...battle, units: battle.units.map((unit) => ({ ...unit, angle: 30 })) };
  const { container } = render(<DisplaySettingsProvider><svg><BattleUnits battle={turned} view="symbols" /></svg></DisplaySettingsProvider>);
  const turnOf = (id: string) => container.querySelector(`[data-part="unit:${id}"] g[transform^="rotate"]`)!;
  expect(['0-1', '0-2', '0-4'].map((id) => turnOf(id).getAttribute('transform'))).toEqual(['rotate(30)', 'rotate(120)', 'rotate(120)']);
  // The symbol of a vehicle stays upright.
  expect(turnOf('0-2').querySelector('svg')).not.toBeNull();
  expect(turnOf('0-1').querySelector('svg')).toBeNull();
});

it('names the units with their side and state', async () => {
  await i18n.changeLanguage('en');
  render(<DisplaySettingsProvider><svg><BattleUnits battle={battle} /></svg></DisplaySettingsProvider>);
  const names = screen.getAllByRole('img').map((image) => image.getAttribute('aria-label'));
  expect(names).toHaveLength(6);
  expect(names).toContain('Side A. Tiger I. Hit points 11 of 11. Organisation lost 2. Shaken');
  expect(names.filter((name) => /^Side A\. .*Grenadier.* [12]\. /.test(name!))).toHaveLength(2);
  expect(names.find((name) => name!.includes('Crew casualties 1 of 3'))).toBeDefined();
  expect(names.find((name) => name!.startsWith('Side B'))).toContain('Hit points 2 of 6. Aiming');
  expect(names.find((name) => name!.endsWith('Destroyed'))).toBeDefined();
});
