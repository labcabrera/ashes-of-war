import type { FactionId, UnitType } from '../domain/types';

export function factionFlagUrl(faction: FactionId) {
  // Germany is shown with the cross of its vehicles, not with its flag.
  return `/images/factions/${faction}.${faction === 'german' ? 'svg' : 'jpg'}`;
}

export function unitImageUrl(faction: FactionId, unitId: string) {
  return `/images/units/${faction}/${unitId}.jpg`;
}

export function unitTypeIconUrl(type: UnitType) {
  return `/images/unit-types/${type}.png`;
}

export function weaponFactionId(weaponId: string): FactionId | undefined {
  if (weaponId.startsWith('german-')) return 'german';
  if (weaponId.startsWith('soviet-union-')) return 'soviet-union';
  if (weaponId.startsWith('united-states-')) return 'united-states';
  return undefined;
}

export function weaponImageUrl(weaponId: string) {
  const faction = weaponFactionId(weaponId);
  const extension = weaponId === 'german-kwk-30-l55' ? 'png' : 'jpg';
  return faction ? `/images/weapons/${faction}/${weaponId}.${extension}` : undefined;
}
