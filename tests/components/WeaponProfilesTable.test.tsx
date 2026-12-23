import { render, screen } from '@testing-library/react';
import { afterAll, describe, expect, it } from 'vitest';
import WeaponProfilesTable from '../../src/components/weapons/WeaponProfilesTable';
import type { Weapon } from '../../src/domain/types';
import i18n from '../../src/i18n';

const weapon: Weapon = {
  id: 'german-gun',
  name: 'Gun',
  faction: 'german',
  from: 1942,
  to: 1945,
  type: 'hard',
  profiles: [
    { id: 'ap', name: 'AP', shots: 1, ballistic: 3, rangeModifier: '50/20/-1',
      penetration: { base: 12, baseDistance: 24, step: 20, modifier: -1, calculated: true }, damage: 2 },
    { id: 'heat', name: 'HEAT', shots: 1, ballistic: -1, rangeModifier: '25/10/-2', penetration: { base: 10, calculated: false } },
  ],
};

describe('WeaponProfilesTable', () => {
  afterAll(() => i18n.changeLanguage('en'));

  it.each([
    ['en', '* Set by hand: no historical penetration table for this ammunition.'],
    ['es', '* Valor asignado a mano: no hay tabla histórica de penetración para esta munición.'],
  ])('shows ballistic, penetration by distance and its missing basis in %s', async (language, note) => {
    await i18n.changeLanguage(language);
    render(<WeaponProfilesTable weapon={weapon} />);
    for (const cell of ['+3', '12 24/20/-1', '-1', '10*']) {
      expect(screen.getByRole('cell', { name: cell })).toBeInTheDocument();
    }
    expect(screen.getByText(note)).toBeInTheDocument();
  });

  it('shows the damage only when a profile has it', async () => {
    await i18n.changeLanguage('en');
    const { rerender } = render(<WeaponProfilesTable weapon={weapon} />);
    expect(screen.getByRole('columnheader', { name: 'Damage' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '+2' })).toBeInTheDocument();
    rerender(<WeaponProfilesTable weapon={{ ...weapon, profiles: [weapon.profiles[1]!] }} />);
    expect(screen.queryByRole('columnheader', { name: 'Damage' })).toBeNull();
  });

  it('identifies the weapons of a unit, even unknown ones', async () => {
    await i18n.changeLanguage('en');
    render(
      <WeaponProfilesTable
        label="Equipped weapons"
        assignments={[
          { id: weapon.id, count: 2, type: 'turret', weapon },
          { id: 'missing', count: 1, type: 'hull' },
        ]}
      />,
    );
    expect(screen.getByRole('cell', { name: '2 x Gun' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '1 x missing' })).toBeInTheDocument();
  });
});
