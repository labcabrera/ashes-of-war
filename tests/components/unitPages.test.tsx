import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeAll, describe, expect, it } from 'vitest';
import { unitsById } from '../../src/data/catalogue';
import i18n from '../../src/i18n';
import { formatUnitKeyword } from '../../src/utils/unitKeywords';
import UnitComparePage from '../../src/pages/UnitComparePage';
import UnitFullPage from '../../src/pages/UnitFullPage';

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/units/:unitId" element={<UnitFullPage />} />
        <Route path="/units/:unitId/compare/:compareUnitId" element={<UnitComparePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('unit pages', () => {
  beforeAll(() => i18n.changeLanguage('en'));
  const [tiger, sherman] = ['german-tiger-i', 'united-states-m4-sherman'].map((id) => unitsById.get(id)!);

  it('shows to-hit and penetration in the profile', () => {
    open(`/units/${tiger!.id}`);
    expect(screen.getByText('To-hit').parentElement?.parentElement).toHaveTextContent(`To-hit${tiger!.toHit}`);
    expect(screen.getByRole('cell', { name: /^11 24\// })).toBeInTheDocument();
  });

  it('opens the keywords of each unit, in the profile and in the comparison', async () => {
    const { keywords = [] } = tiger!;
    open(`/units/${tiger!.id}`);
    fireEvent.click(screen.getByRole('button', { name: formatUnitKeyword(keywords[0]!, i18n.t) }));
    expect(screen.getByRole('dialog')).toHaveAccessibleName(formatUnitKeyword(keywords[0]!, i18n.t));
    cleanup();

    open(`/units/${tiger!.id}/compare/${sherman!.id}`);
    const cells = within(screen.getByRole('cell', { name: i18n.t('units.detail.keywords') }).closest('tr')!).getAllByRole('cell');
    expect([cells[1]!, cells[2]!].map((cell) => within(cell).getAllByRole('button').map(({ textContent }) => textContent))).toEqual(
      [tiger!, sherman!].map((unit) => unit.keywords!.map((keyword) => formatUnitKeyword(keyword, i18n.t))),
    );
    fireEvent.click(within(cells[2]!).getAllByRole('button')[0]!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('compares to-hit', () => {
    open(`/units/${tiger!.id}/compare/${sherman!.id}`);
    const row = screen.getByRole('cell', { name: 'To-hit' }).closest('tr')!;
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'To-hit', String(tiger!.toHit), String(sherman!.toHit),
    ]);
  });
});
