import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterAll, beforeEach, expect, it } from 'vitest';
import CompanyDiagram from '../../src/components/companies/CompanyDiagram';
import { typeDiagram } from '../../src/components/companies/typeDiagram';
import { allCompanies, companiesById } from '../../src/data/catalogue';
import { DisplaySettingsProvider } from '../../src/hooks/useDisplaySettings';
import i18n from '../../src/i18n';
import CompanyDetailPage from '../../src/pages/CompanyDetailPage';

beforeEach(() => i18n.changeLanguage('en'));
afterAll(() => i18n.changeLanguage('en'));
const show = (id: string) => {
  const company = companiesById.get(id)!;
  return render(
    <DisplaySettingsProvider>
      <CompanyDiagram title={company.name} items={typeDiagram(company, i18n.t)} />
    </DisplaySettingsProvider>,
  );
};

it('tells mandatory and optional boxes apart with text as well as colour', () => {
  show('german-infantry-company');
  const boxes = screen.getAllByText('Rifle platoon').map((title) => title.closest('[data-slot]')!);
  expect(boxes.map((box) => box.getAttribute('data-slot'))).toEqual(['mandatory', 'optional']);
  expect(boxes[0]).toHaveTextContent('Mandatory · ×2');
  expect(boxes[1]).toHaveTextContent('Optional · up to 1 more');
});

it('puts the slots of a group inside it', () => {
  show('german-panzergrenadier-company');
  const platoon = screen.getAllByText('Panzergrenadier platoon')[0]!.closest('li')!;
  const squad = within(platoon).getAllByText('Squad')[0]!.closest('li')!;
  expect(within(squad).getByText('Transport')).toBeInTheDocument();
  expect(within(platoon).queryByText('Mortar')).toBeNull();
});

it('shows a different symbol for each kind of infantry', () => {
  const { container } = show('german-infantry-company');
  const symbols = [...container.querySelectorAll('[data-symbol]')].map((symbol) => symbol.getAttribute('data-symbol'));
  expect(symbols).toEqual(expect.arrayContaining(['command', 'rifle', 'machine-gun', 'mortar', 'medic']));
});

it.each(['en', 'es'])('shows every company in %s, as a draft', async (language) => {
  await i18n.changeLanguage(language);
  for (const company of allCompanies) {
    const { container, unmount } = render(
      <DisplaySettingsProvider>
        <MemoryRouter initialEntries={[`/companies/${company.id}`]}>
          <Routes><Route path="/companies/:companyId" element={<CompanyDetailPage />} /></Routes>
        </MemoryRouter>
      </DisplaySettingsProvider>,
    );
    expect(screen.queryAllByText(i18n.t('companies.draftNotice'))).toHaveLength(company.draft ? 1 : 0);
    expect(container.textContent).not.toMatch(/(companies|units)\./);
    // Its type is shown with the symbol of the diagrams.
    expect(container.querySelector(`[data-symbol="${company.classification}"]`)).not.toBeNull();
    unmount();
  }
});
