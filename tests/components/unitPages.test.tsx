import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeAll, describe, expect, it } from 'vitest';
import { unitsById } from '../../src/data/catalogue';
import i18n from '../../src/i18n';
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
    expect(screen.getByRole('cell', { name: /^12 24\// })).toBeInTheDocument();
  });

  it('compares to-hit', () => {
    open(`/units/${tiger!.id}/compare/${sherman!.id}`);
    const row = screen.getByRole('cell', { name: 'To-hit' }).closest('tr')!;
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'To-hit', String(tiger!.toHit), String(sherman!.toHit),
    ]);
  });
});
