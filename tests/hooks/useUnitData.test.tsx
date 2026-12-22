import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useUnitData } from '../../src/hooks/useUnitData';

const search = (address: string) =>
  renderHook(() => ({ data: useUnitData(), address: useLocation().search }), {
    wrapper: ({ children }) => <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>,
  }).result;

describe('useUnitData', () => {
  it('reads the search from the address', () => {
    const { data } = search('/units?faction=german&type=tank&sort=frontArmour-desc').current;
    expect(data.units[0]?.name).toBe('Tiger II');
    expect(data.units.every(({ faction, type }) => faction === 'german' && type === 'tank')).toBe(true);
  });

  it('ignores unknown values and applies the rest', () => {
    const { data } = search(
      '/units?faction=german&faction=atlantis&type=submarine&weapon=laser&from=abc&maxCost=-3&sort=beauty',
    ).current;
    expect(data.filters).toEqual({ name: '', factions: ['german'], types: [], keywords: [] });
    expect(data.sort).toEqual({ key: 'name', descending: false });
    expect(data.units.length).toBeGreaterThan(0);
  });

  it('writes changes to the address, goes back to the first page and drops defaults', () => {
    const result = search('/units?page=2&view=table');
    act(() => result.current.data.setFactions(['german']));
    expect(result.current.address).toBe('?view=table&faction=german');
    act(() => result.current.data.setFactions([]));
    const { min, max } = result.current.data.yearBounds;
    act(() => result.current.data.setYearRange([min, max]));
    expect(result.current.address).toBe('?view=table');
  });
});
