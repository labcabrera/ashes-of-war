import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import BattleUnits from '../../src/components/battle/BattleUnits';
import CommandAuras from '../../src/components/battle/CommandAuras';
import { UnitState } from '../../src/components/battle/UnitPanel';
import type { Battle, BattleUnit } from '../../src/domain/battle/types';
import { DisplaySettingsProvider } from '../../src/hooks/useDisplaySettings';
import i18n from '../../src/i18n';

const unit = (unitId: string, extra: Partial<BattleUnit>): BattleUnit => ({
  id: '0-1', unitId, side: 0, status: 'ready', at: { x: 10, y: 10 }, angle: 90, hitPoints: 7, casualties: 0, disorder: 2, shaken: false, bloodied: false,
  alarmed: false, failedRecovery: 0, watching: false, dugIn: false, fired: [], used: {}, jammed: {}, ...extra,
});
const battle = (units: BattleUnit[]) => ({ units, playerTurn: 1, active: 0 }) as unknown as Battle;
const valueOf = (name: string) => screen.getByRole('meter', { name }).getAttribute('aria-valuetext');

beforeEach(() => i18n.changeLanguage('en'));

const drawState = (value: BattleUnit) =>
  render(<DisplaySettingsProvider><UnitState battle={battle([value])} unit={value} /></DisplaySettingsProvider>);
const drawTable = (value: BattleUnit) => {
  const { container } = render(<DisplaySettingsProvider><svg><BattleUnits battle={battle([value])} /></svg></DisplaySettingsProvider>);
  const count = (selector: string) => container.querySelectorAll(selector).length;
  return {
    bar: count('[data-bar="hitPoints"]'),
    casualties: [count('rect[data-counter="casualties"][data-lost]'), count('rect[data-counter="casualties"]')],
    organisation: count('circle[data-counter="organisation"]'),
  };
};
const SQUAD = 'german-wehrmacht-grenadier-squad';

it('shows the hit points left and the organisation lost', () => {
  drawState(unit('german-tiger-i', { shaken: true }));
  expect([valueOf('Hit points'), valueOf('Organisation lost')]).toEqual(['7 of 11', '2 of 6']);
  expect(screen.getByText('Shaken')).toBeInTheDocument();
});

it('says how much of the organisation lost are casualties of infantry', () => {
  drawState(unit(SQUAD, { hitPoints: 5, disorder: 5 }));
  expect([valueOf('Hit points'), valueOf('Organisation lost')]).toEqual(['5 of 6', '5 of 6, 1 casualty']);
});

it('writes the crew casualties of a gun, which are not its hit points nor its organisation', () => {
  drawState(unit('german-7.5-cm-pak-40', { hitPoints: 8, disorder: 0, casualties: 1 }));
  expect([valueOf('Hit points'), valueOf('Organisation lost')]).toEqual(['8 of 8', '0 of 6']);
  expect(screen.getByText('Crew casualties 1 of 3')).toBeInTheDocument();
});

it.each([
  ['an untouched squad', SQUAD, { hitPoints: 6, disorder: 0 }, { bar: 0, casualties: [0, 0], organisation: 0 }],
  ['a disorganised squad', SQUAD, { hitPoints: 6, disorder: 3 }, { bar: 0, casualties: [0, 0], organisation: 3 }],
  ['a squad with a casualty', SQUAD, { hitPoints: 5, disorder: 5 }, { bar: 0, casualties: [1, 6], organisation: 4 }],
  ['a headquarters with two', 'german-kompanietrupp', { hitPoints: 4, disorder: 2 }, { bar: 0, casualties: [2, 6], organisation: 0 }],
  ['a tank', 'german-tiger-i', { disorder: 2 }, { bar: 1, casualties: [0, 0], organisation: 2 }],
  ['a gun with crew casualties', 'german-7.5-cm-pak-40', { hitPoints: 8, casualties: 2, disorder: 1 }, { bar: 1, casualties: [0, 0], organisation: 1 }],
])('puts under %s the counters of what it has lost', (_, id, extra, expected) => {
  expect(drawTable(unit(id, extra))).toEqual(expected);
});

it('keeps the photographs horizontal, and turns only the point of their frame', () => {
  const tiger = unit('german-tiger-i', { angle: 225 });
  const { container } = render(
    <DisplaySettingsProvider><svg><BattleUnits battle={battle([tiger])} view="photos" /></svg></DisplaySettingsProvider>,
  );
  for (let part = container.querySelector('image') as Element | null; part && !part.hasAttribute('data-part'); part = part.parentElement) {
    expect(part.getAttribute('transform') ?? 'rotate(0)').toBe('rotate(0)');
  }
  const [x, y] = container.querySelector('[data-nose]')!.getAttribute('d')!.split('Q')[1]!.split(' ').slice(2).map(Number) as [number, number];
  expect(x).toBeLessThan(-1.6);
  expect(y).toBeCloseTo(x);
});

it('writes the short names of the units when they are asked for, with their number', () => {
  const squad = unit('german-wehrmacht-grenadier-squad', { hitPoints: 6, number: 2 });
  const draw = (hasNames: boolean) => (
    <DisplaySettingsProvider><svg><BattleUnits battle={battle([squad])} hasNames={hasNames} /></svg></DisplaySettingsProvider>
  );
  const { container, rerender } = render(draw(false));
  expect(container.querySelector('[data-name]')).toBeNull();
  rerender(draw(true));
  expect(container.querySelector('[data-name]')).toHaveTextContent('Grenadiers 2');
  // Read aloud, it is still the whole one.
  expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Wehrmacht Grenadier Squad 2');
});

it('marks the units that can still do something with what they can do', () => {
  const tiger = unit('german-tiger-i', {});
  const draw = (phase: string, pending: string[]) => (
    <DisplaySettingsProvider><svg><BattleUnits battle={{ ...battle([tiger]), phase } as Battle} pending={new Set(pending)} /></svg></DisplaySettingsProvider>
  );
  const { container, rerender } = render(draw('movement', ['0-1']));
  const icon = () => container.querySelector('[data-pending] path')?.getAttribute('d');
  const movement = icon();
  expect(movement).toBeTruthy();
  rerender(draw('combat', ['0-1']));
  expect(icon()).toBeTruthy();
  expect(icon()).not.toBe(movement);
  rerender(draw('combat', []));
  expect(icon()).toBeUndefined();
});

it('draws the distance of the HQs that are on the table', () => {
  const units = [unit('german-kompanietrupp', { hitPoints: 3, command: 'company' }), unit('german-kompanietrupp', { id: '0-2', status: 'fled', command: 'company' }), unit('german-kompanietrupp', { id: '0-4' }), unit('german-tiger-i', { id: '0-3' })];
  const { container } = render(
    <DisplaySettingsProvider><svg><CommandAuras battle={{ ...battle(units), map: { width: 72, height: 48 } } as Battle} /></svg></DisplaySettingsProvider>,
  );
  expect(container.querySelectorAll('[data-aura]')).toHaveLength(1);
  expect(container.querySelector('[data-aura="0-1"] circle')).toHaveAttribute('r', '24');
});
