import { render, screen } from '@testing-library/react';
import { afterAll, describe, expect, it } from 'vitest';
import UnitExceptions from '../../src/components/units/UnitExceptions';
import { ruleset } from '../../src/data/catalogue';
import { deriveUnit } from '../../src/domain/ruleset/derive';
import i18n from '../../src/i18n';
import { tank } from '../domain/fixtures';

describe('UnitExceptions', () => {
  afterAll(() => i18n.changeLanguage('en'));
  const unit = deriveUnit({ ...tank, overrides: { toHit: { value: 6, reason: 'Low profile' } } }, ruleset);

  it.each([
    ['en', 'To hit: 6 (calculated: 5) — Low profile'],
    ['es', 'Para impactar: 6 (calculado: 5) — Low profile'],
  ])('shows the value in use, the calculated one and the reason in %s', async (language, text) => {
    await i18n.changeLanguage(language);
    const { container } = render(<UnitExceptions unit={unit} />);
    expect(container).toHaveTextContent(text);
  });

  it('shows nothing without exceptions', () => {
    render(<UnitExceptions unit={deriveUnit(tank, ruleset)} />);
    expect(screen.queryByText(/./)).not.toBeInTheDocument();
  });
});
