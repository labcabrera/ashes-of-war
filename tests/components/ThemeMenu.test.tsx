import { useTheme } from '@mui/material';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ThemeMenu from '../../src/components/layout/ThemeMenu';
import { DISPLAY_SETTINGS_KEY, DisplaySettingsProvider } from '../../src/hooks/useDisplaySettings';
import i18n from '../../src/i18n';
import { themes, type ThemeId } from '../../src/theme';

const Ground = () => <output>{useTheme().colours.ground}</output>;
const show = (stored?: string) => {
  if (stored !== undefined) localStorage.setItem(DISPLAY_SETTINGS_KEY, stored);
  return render(<DisplaySettingsProvider><ThemeMenu /><Ground /></DisplaySettingsProvider>);
};
const expectTheme = (id: ThemeId) => expect(screen.getByRole('status')).toHaveTextContent(themes[id].colours.ground);
const openMenu = () => fireEvent.click(screen.getByRole('button', { name: 'Choose theme' }));

beforeEach(async () => {
  localStorage.removeItem(DISPLAY_SETTINGS_KEY);
  await i18n.changeLanguage('en');
});
afterEach(() => vi.restoreAllMocks());

it('starts with the Allied theme', () => {
  show();
  expectTheme('allied');
});

it.each(['german', 'soviet', 'allied'] as const)('opens with the saved %s theme', (theme) => {
  show(JSON.stringify({ theme }));
  expectTheme(theme);
});

it.each(['{"unitTypeIconStyle":"pictogram"}', '{"theme":"other"}', 'null', '3', 'not json'])('ignores the settings %s', (stored) => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  show(stored);
  expectTheme('allied');
});

it('marks the current theme, changes it at once and remembers it', () => {
  show();
  openMenu();
  expect(screen.getAllByRole('menuitemradio').map(({ textContent }) => textContent)).toEqual(['Germans', 'Soviets', 'Allies']);
  expect(screen.getByRole('menuitemradio', { checked: true })).toHaveTextContent('Allies');
  fireEvent.click(screen.getByRole('menuitemradio', { name: 'Soviets' }));
  expectTheme('soviet');
  expect(JSON.parse(localStorage.getItem(DISPLAY_SETTINGS_KEY)!)).toEqual({ theme: 'soviet', battleView: 'symbols', hasUnitNames: false, hasCommandAuras: false, hasObjectiveMarks: true, hasObjectiveRanges: true, hasSightZone: true, hasFiringArcs: true, computerSpeed: 'normal' });
});

it('keeps the view of the battles when the theme changes', () => {
  show(JSON.stringify({ theme: 'german', battleView: 'photos' }));
  openMenu();
  fireEvent.click(screen.getByRole('menuitemradio', { name: 'Soviets' }));
  expect(JSON.parse(localStorage.getItem(DISPLAY_SETTINGS_KEY)!)).toEqual({ theme: 'soviet', battleView: 'photos', hasUnitNames: false, hasCommandAuras: false, hasObjectiveMarks: true, hasObjectiveRanges: true, hasSightZone: true, hasFiringArcs: true, computerSpeed: 'normal' });
});

it('moves with the keyboard, starting at the current theme', () => {
  show(JSON.stringify({ theme: 'german' }));
  openMenu();
  expect(screen.getByRole('menuitemradio', { name: 'Germans' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
  expect(screen.getByRole('menuitemradio', { name: 'Soviets' })).toHaveFocus();
});

it('changes the theme even if the browser refuses to save it', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full');
  });
  show();
  openMenu();
  fireEvent.click(screen.getByRole('menuitemradio', { name: 'Germans' }));
  expectTheme('german');
});
