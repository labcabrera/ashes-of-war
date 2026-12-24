import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import MapEditor from '../../src/components/maps/MapEditor';
import { addElement, createMap } from '../../src/domain/map/edit';
import { startHistory, type History } from '../../src/domain/map/history';
import type { BattleMap } from '../../src/domain/map/types';
import { DisplaySettingsProvider } from '../../src/hooks/useDisplaySettings';
import i18n from '../../src/i18n';

const onChange = vi.fn<(history: History<BattleMap>) => void>();
const saved = () => onChange.mock.lastCall![0].present;
const map = addElement(addElement(createMap({ name: 'Test', width: 72, height: 48 }), 'woods', { x: 10, y: 10 }), 'road', { x: 36, y: 24 });
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));

beforeEach(async () => {
  onChange.mockClear();
  await i18n.changeLanguage('en');
  render(<DisplaySettingsProvider><MapEditor start={startHistory(map)} onChange={onChange} /></DisplaySettingsProvider>);
});

it('names the elements and the zones of the drawing', () => {
  const drawing = within(screen.getByRole('group', { name: 'Test' }));
  expect(drawing.getAllByRole('img').map((part) => part.getAttribute('aria-label')))
    .toEqual(['Deployment zone A', 'Deployment zone B', 'Woods 1', 'Road 1']);
  expect(onChange).not.toHaveBeenCalled();
});

it('marks an effect that was changed and returns to the original one', async () => {
  await press('Woods 1');
  await userEvent.click(screen.getByLabelText('Blocks sight'));
  expect(saved().elements[0]).toMatchObject({ effects: { blocksSight: false } });
  expect(screen.getByText('Its effects differ from those of its kind.')).toBeInTheDocument();
  await press('Original effects');
  expect(saved().elements[0]).not.toHaveProperty('effects');
  expect(screen.queryByText('Its effects differ from those of its kind.')).toBeNull();
});

it('changes the numbers, the order and the copies of an element, and undoes them one by one', async () => {
  await press('Woods 1');
  const width = screen.getAllByLabelText('Width')[0]!;
  await userEvent.clear(width);
  await userEvent.type(width, '14{Enter}');
  await press('Bring to front');
  expect(saved().elements.map(({ kind, width: size }) => [kind, size])).toEqual([['road', 2], ['woods', 14]]);
  await press('Duplicate');
  expect(saved().elements).toHaveLength(3);
  await press('Delete');
  expect(saved().elements).toHaveLength(2);
  for (let step = 0; step < 4; step += 1) await press('Undo');
  expect(saved()).toEqual(map);
  expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
  await press('Redo');
  expect(saved().elements[0]).toMatchObject({ width: 14 });
});

it('leaves the keys of a field to the field', async () => {
  await press('Woods 1');
  fireEvent.keyDown(screen.getByLabelText('X'), { key: 'Delete' });
  fireEvent.keyDown(screen.getByLabelText('X'), { key: 'ArrowUp' });
  expect(onChange).not.toHaveBeenCalled();
});

it('moves and turns by the steps that are chosen', async () => {
  const choose = async (label: string, option: string) => {
    await userEvent.click(screen.getByRole('combobox', { name: label }));
    await userEvent.click(screen.getByRole('option', { name: option }));
  };
  await press('Woods 1');
  const key = (name: string) => fireEvent.keyDown(screen.getByRole('button', { name: 'Woods 1' }), { key: name });
  key('ArrowRight');
  key('r');
  expect(saved().elements[0]).toMatchObject({ x: 11, angle: 15 });
  await choose('Step', '0.25"');
  await choose('Turn', '1°');
  key('ArrowRight');
  key('r');
  expect(saved().elements[0]).toMatchObject({ x: 11.25, angle: 16 });
});

it('zooms in and out', async () => {
  expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  await press('Zoom in');
  expect(screen.getByRole('button', { name: 'Zoom out' })).toBeEnabled();
  await press('Whole table');
  expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
});
