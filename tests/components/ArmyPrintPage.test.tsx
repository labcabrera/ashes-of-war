import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it } from 'vitest';
import { catalogue, companiesById } from '../../src/data/catalogue';
import { addCompany, createArmy, fillSlot } from '../../src/domain/army/edit';
import { ARMIES_KEY } from '../../src/hooks/useArmyList';
import i18n from '../../src/i18n';
import ArmyPrintPage from '../../src/pages/ArmyPrintPage';

beforeEach(() => i18n.changeLanguage('en'));

it('prints the structure and the mandatory slots that are empty', () => {
  const start = addCompany(
    createArmy('german', { name: 'Force', pointBudget: 500 }, 'companies'),
    companiesById.get('german-infantry-company'),
  );
  const army = fillSlot(start, { parentId: start.nodes.find(({ slotId }) => slotId === 'company-hq')!.id, slotId: 'company-command-stand' }, 'german-kompanietrupp', catalogue);
  localStorage.setItem(ARMIES_KEY, JSON.stringify({ _version: 5, armies: [army] }));
  render(
    <MemoryRouter initialEntries={[`/print/${army.id}`]}>
      <Routes><Route path="/print/:armyId" element={<ArmyPrintPage />} /></Routes>
    </MemoryRouter>,
  );

  expect(screen.getByText('Infanteriekompanie')).toBeInTheDocument();
  expect(screen.getByText(/^Company command: 1 x/)).toBeInTheDocument();
  expect(screen.getAllByText('Unit missing')).toHaveLength(4);
  expect(screen.queryByText(/Mortar/)).toBeNull();
});
