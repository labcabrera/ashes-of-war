import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import NatoSymbol, { type SymbolId } from '../../src/components/symbols/NatoSymbol';
import { symbolName } from '../../src/components/companies/typeDiagram';
import { UNIT_ROLES, UNIT_TYPES } from '../../src/domain/types';
import i18n from '../../src/i18n';

const ids: SymbolId[] = [...UNIT_TYPES, ...UNIT_ROLES];

it('has a different symbol for every type and role', () => {
  const drawings = ids.map((symbol) => {
    const { container, unmount } = render(<NatoSymbol symbol={symbol} />);
    const drawing = container.querySelector('svg')!.innerHTML;
    unmount();
    return drawing;
  });
  expect(new Set(drawings).size).toBe(ids.length);
});

it.each(['en', 'es'])('has a different name for every one in %s', (lng) => {
  const names = ids.map((id) => symbolName(id, i18n.getFixedT(lng)));
  expect(names.filter((name) => /\./.test(name))).toEqual([]);
  expect(new Set(names).size).toBe(ids.length);
});

it('is an image only when it has a text equivalent', () => {
  render(<><NatoSymbol symbol="tank" /><NatoSymbol symbol="mortar" label="Mortar" /></>);
  expect(screen.getAllByRole('img')).toHaveLength(1);
  expect(screen.getByRole('img', { name: 'Mortar' })).toBeInTheDocument();
});
