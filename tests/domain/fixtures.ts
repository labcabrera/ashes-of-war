import type { InfantryEntry, TowedEntry, VehicleEntry } from '../../src/domain/types';

const plate = (thicknessMM: number, inclinationDeg = 0) => ({ thicknessMM, inclinationDeg });

export const tank: VehicleEntry = {
  id: 'german-tank',
  name: 'Tank',
  type: 'tank',
  faction: 'german',
  from: 1942,
  to: 1945,
  reviewedAt: '2026-06-10',
  historical: {
    combatWeightTons: 24,
    speedKmh: { road: 40, offRoad: 20 },
    armor: { front: plate(51, 56), side: plate(38), rear: plate(38), exposed: plate(19) },
    sourceUrl: 'https://example.org/tank',
  },
  game: { resilience: 3, recover: 3, morale: 4 },
};

const pace = { road: 10, crossCountry: 8, rough: 4 };
export const squad: InfantryEntry = {
  id: 'german-squad',
  name: 'Squad',
  type: 'infantry',
  roles: ['rifle'],
  faction: 'german',
  from: 1939,
  to: 1945,
  game: {
    cost: 11,
    hitPoints: 3,
    movement: { tactical: pace, cruise: pace, dash: pace },
    resilience: 3,
    recover: 3,
    morale: 4,
    members: 10,
    baseCount: 2,
  },
};

export const gun: TowedEntry = {
  id: 'german-pak',
  name: 'PaK',
  type: 'towed-anti-tank',
  faction: 'german',
  from: 1941,
  to: 1945,
  reviewedAt: '2026-06-10',
  historical: { combatWeightTons: 1.5, sourceUrl: 'https://example.org/pak' },
  game: {
    cost: 24,
    hitPoints: 8,
    movement: { tactical: pace, cruise: pace, dash: pace },
    resilience: 3,
    recover: 3,
    morale: 4,
    casualtiesThreshold: 3,
  },
};
