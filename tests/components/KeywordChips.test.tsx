import { readFileSync } from 'node:fs';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import KeywordChips from '../../src/components/keywords/KeywordChips';
import i18n from '../../src/i18n';

const answer = (url: string) => Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));

beforeEach(async () => {
  await i18n.changeLanguage('es');
  vi.stubGlobal('fetch', vi.fn(answer));
});
afterEach(() => vi.unstubAllGlobals());

const open = (name: string, keywords: string[]) => {
  render(<MemoryRouter><KeywordChips keywords={keywords} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name }));
  return screen.getByRole('dialog');
};
const button = (dialog: HTMLElement, name: string) => within(dialog).getByRole('button', { name });

// First, because the texts are kept once they are loaded.
it('explains that the rule could not be loaded, and works when it is opened again', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
  const dialog = open('Radio', ['radio']);
  expect(await within(dialog).findByText(/No se ha podido cargar/)).toBeInTheDocument();
  fireEvent.click(button(dialog, 'Cerrar'));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  vi.stubGlobal('fetch', vi.fn(answer));
  fireEvent.click(screen.getByRole('button', { name: 'Radio' }));
  expect(await screen.findByText(/pueden comunicarse a distancia/)).toBeInTheDocument();
});

it('shows the rule and where to read more', async () => {
  const dialog = open('Radio', ['radio']);
  expect(dialog).toHaveAccessibleName('Radio');
  await within(dialog).findByText(/pueden comunicarse a distancia/);
  expect(within(dialog).getByRole('link', { name: 'Ver en el reglamento' })).toHaveAttribute('href', '/rules/keywords#radio');
  expect(within(dialog).getByRole('link', { name: 'Unidades con esta keyword' })).toHaveAttribute('href', '/units?keyword=radio');
  expect(within(dialog).queryByRole('group')).toBeNull();
  expect(within(dialog).queryByRole('alert')).toBeNull();
});

it('says the value of the unit, or that it has none yet', async () => {
  const dialog = open('Transporte (10)', ['transport-10', 'reconnaissance', 'low-reliability']);
  await within(dialog).findByText('En esta unidad, X es 10.');
  expect(within(dialog).getByRole('link', { name: 'Unidades con esta keyword' })).toHaveAttribute('href', '/units?keyword=transport');
  fireEvent.click(button(dialog, 'Baja fiabilidad'));
  expect(dialog).toHaveAccessibleName('Baja fiabilidad');
  expect(within(dialog).getByText('En el reglamento: Unreliable X')).toBeInTheDocument();
  expect(within(dialog).getByText(/todavía no está definido/)).toBeInTheDocument();
  expect(button(dialog, 'Baja fiabilidad')).toHaveAttribute('aria-pressed', 'true');
  expect(button(dialog, 'Transporte (10)')).toHaveAttribute('aria-pressed', 'false');
});

it('says that a rule is pending', async () => {
  const dialog = open('Descubierto', ['open-topped', 'medic']);
  expect(await within(dialog).findByText(/pendiente de redactar/)).toBeInTheDocument();
  expect(within(dialog).queryByRole('link', { name: 'Ver en el reglamento' })).toBeNull();
  expect(within(dialog).getByRole('link', { name: 'Unidades con esta keyword' })).toBeInTheDocument();
  fireEvent.click(button(dialog, 'Médico'));
  expect(within(dialog).getByText(/pendiente de redactar/)).toBeInTheDocument();
  expect(dialog).not.toHaveTextContent('TODO');
});

it('follows the links between rules and comes back', async () => {
  const dialog = open('Radio', ['radio', 'rare']);
  fireEvent.click(await within(dialog).findByRole('link', { name: 'solicitar apoyo de artillería' }));
  expect(dialog).toHaveAccessibleName('Artillery Observer');
  expect(within(dialog).getByRole('heading', { name: 'Artillery Observer' })).toHaveFocus();
  fireEvent.click(within(dialog).getByRole('link', { name: 'HQ' }));
  expect(dialog).toHaveAccessibleName('HQ');
  fireEvent.click(button(dialog, 'Volver a la anterior'));
  fireEvent.click(button(dialog, 'Volver a la anterior'));
  expect(dialog).toHaveAccessibleName('Radio');
  expect(within(dialog).queryByRole('button', { name: 'Volver a la anterior' })).toBeNull();
});

it('says that the rule is in another language', async () => {
  await i18n.changeLanguage('en');
  const dialog = open('Radio', ['radio']);
  expect(await within(dialog).findByText(/only available in Spanish/)).toBeInTheDocument();
});
