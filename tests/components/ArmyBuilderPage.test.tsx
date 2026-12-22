import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { allUnits, ruleset } from '../../src/data/catalogue';
import { ARMIES_KEY } from '../../src/hooks/useArmyList';
import i18n from '../../src/i18n';
import ArmyBuilderPage from '../../src/pages/ArmyBuilderPage';

const army = {
  id: 'army', name: 'Barbarossa', armyTypeId: 'custom-german', faction: 'german', pointBudget: 500, year: 1941,
  rulesetVersion: ruleset.version, savedAt: '2026-12-22T12:00:00.000Z',
  nodes: [
    { id: 'root', kind: 'army', label: 'Barbarossa', parentId: null },
    { id: 'typed', kind: 'company', label: 'First', parentId: 'root', companyTypeId: 'german-infantry-company' },
    { id: 'free', kind: 'company', label: 'Second', parentId: 'root' },
  ],
};

function open(value: object = army) {
  localStorage.setItem(ARMIES_KEY, JSON.stringify({ _version: 4, armies: [value] }));
  render(
    <MemoryRouter initialEntries={['/army-builder?army=army']}>
      <ArmyBuilderPage />
    </MemoryRouter>,
  );
}
const stored = () => JSON.parse(localStorage.getItem(ARMIES_KEY)!).armies;

describe('ArmyBuilderPage', () => {
  beforeEach(() => i18n.changeLanguage('en'));

  it('checks only the companies that follow a type', () => {
    open();
    expect(screen.getByText('Company headquarters: 0/1')).toBeInTheDocument();
    expect(screen.getAllByText(/headquarters/)).toHaveLength(1);
  });

  it('offers only units of the year, by name and type, and adds several in a row', () => {
    open();
    fireEvent.click(screen.getAllByRole('button', { name: 'Add unit' })[2]!);
    const dialog = within(screen.getByRole('dialog'));
    const offered = () => dialog.getAllByRole('button', { name: /^Add / }).length;
    expect(offered()).toBe(allUnits.filter((unit) => unit.faction === 'german' && unit.from <= 1941 && unit.to >= 1941).length);
    expect(dialog.queryByRole('button', { name: 'Add Tiger I' })).toBeNull();

    fireEvent.change(dialog.getByRole('searchbox'), { target: { value: 'panzer iv' } });
    const first = dialog.getAllByRole('button', { name: /^Add Panzer IV/ })[0]!;
    expect(offered()).toBe(dialog.getAllByRole('button', { name: /^Add Panzer IV/ }).length);
    fireEvent.click(first);
    fireEvent.click(first);
    expect(dialog.getByText('2 in this element')).toBeInTheDocument();
    expect(stored()[0].nodes[3]).toMatchObject({ parentId: 'free', quantity: 2 });
  });

  it('asks before deleting a list', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Delete: Barbarossa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(stored()).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Delete: Barbarossa' }));
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    expect(stored()).toHaveLength(0);
  });

  it('duplicates a list', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Duplicate: Barbarossa' }));
    expect(stored().map(({ name }: { name: string }) => name)).toEqual(['Barbarossa', 'Barbarossa (copy)']);
  });

  it('does not warn about lists of the current ruleset', () => {
    open();
    expect(screen.queryByText(/other game values/)).toBeNull();
  });

  it.each([undefined, '0.0.1'])('warns about a list of ruleset %s', (rulesetVersion) => {
    open({ ...army, rulesetVersion });
    expect(screen.getByText(/other game values/)).toBeInTheDocument();
  });

  it('marks exceeded points', () => {
    const tigers = { id: 'u', kind: 'unit', label: 'Tigers', parentId: 'root', unitId: 'german-tiger-i', quantity: 50 };
    open({ ...army, nodes: [...army.nodes, tigers] });
    expect(screen.getAllByText('Exceeded').length).toBeGreaterThan(1);
  });
});
