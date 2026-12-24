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

it('shows the hit points and the organisation that a unit has left', () => {
  const tiger = unit('german-tiger-i', { shaken: true });
  render(<DisplaySettingsProvider><UnitState battle={battle([tiger])} unit={tiger} /></DisplaySettingsProvider>);
  expect([valueOf('Hit points'), valueOf('Organisation')]).toEqual(['7 of 11', '4 of 6']);
  expect(screen.getByText('Shaken')).toBeInTheDocument();
  expect(screen.queryByText(/Organisation lost/)).toBeNull();
});

it('writes the crew casualties of a gun, which are not its hit points', () => {
  const gun = unit('german-7.5-cm-pak-40', { hitPoints: 8, disorder: 0, casualties: 1 });
  render(<DisplaySettingsProvider><UnitState battle={battle([gun])} unit={gun} /></DisplaySettingsProvider>);
  expect([valueOf('Hit points'), valueOf('Organisation')]).toEqual(['8 of 8', '6 of 6']);
  expect(screen.getByText('Crew casualties 1 of 3')).toBeInTheDocument();
});

it('draws on the table a whole bar and another one with pieces, told apart without colour', () => {
  const tiger = unit('german-tiger-i', {});
  const { container } = render(
    <DisplaySettingsProvider><svg><BattleUnits battle={battle([tiger])} view="symbols" targetIds={new Set()} inRange={new Set()} pending={new Set()} /></svg></DisplaySettingsProvider>,
  );
  expect(container.querySelectorAll('[data-bar="hitPoints"]')).toHaveLength(1);
  expect(container.querySelectorAll('[data-bar="organisation"]')).toHaveLength(6);
  expect(container.querySelectorAll('[data-bar="organisation"][data-full]')).toHaveLength(4);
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

it('draws the distance of the units in command that are on the table', () => {
  const units = [unit('german-kompanietrupp', { hitPoints: 3 }), unit('german-kompanietrupp', { id: '0-2', status: 'fled' }), unit('german-tiger-i', { id: '0-3' })];
  const { container } = render(
    <DisplaySettingsProvider><svg><CommandAuras battle={{ ...battle(units), map: { width: 72, height: 48 } } as Battle} /></svg></DisplaySettingsProvider>,
  );
  expect(container.querySelectorAll('[data-aura]')).toHaveLength(1);
  expect(container.querySelector('[data-aura="0-1"] circle')).toHaveAttribute('r', '16');
});
