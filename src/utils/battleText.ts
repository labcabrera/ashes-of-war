/**
 * Names of the units of a battle, and texts of what happens in it.
 */
import { battleRules } from '../data/battle';
import { fullHitPoints } from '../domain/battle/fire';
import { isGun, profileOf } from '../domain/battle/field';
import type { Battle, BattleEvent, BattleUnit, Refusal, Side } from '../domain/battle/types';
import { formatModifier } from './profileFormat';

type Translate = (key: string, options?: Record<string, unknown>) => string;

export const unitName = (unit: BattleUnit) => `${profileOf(unit, battleRules).name}${unit.number ? ` ${unit.number}` : ''}`;
export const sideName = ({ forces }: Pick<Battle, 'forces'>, side: Side, t: Translate) =>
  t('battle.sideNamed', { letter: 'AB'[side], name: forces[side].name });
export const formatDistance = (distance: number) => String(Math.round(distance * 10) / 10);

export const reasonText = ({ reason, by }: Refusal, t: Translate) =>
  t(`battle.reason.${reason}`, { terrain: by && t(`maps.kinds.${by}`) });

/** Everything that tells a unit apart from an untouched one. */
export function stateTexts(unit: BattleUnit, { playerTurn }: Pick<Battle, 'playerTurn'>, t: Translate): string[] {
  if (unit.status !== 'ready') return [t(`battle.state.${unit.status}`)];
  const profile = profileOf(unit, battleRules);
  const threshold = isGun(unit, battleRules) && 'casualtiesThreshold' in profile ? profile.casualtiesThreshold : undefined;
  return [
    t('battle.state.hitPoints', { current: unit.hitPoints, total: fullHitPoints(unit, battleRules) }),
    threshold !== undefined && t('battle.state.casualties', { current: unit.casualties, total: threshold }),
    unit.disorder > 0 && t('battle.state.disorder', { count: unit.disorder }),
    unit.shaken && t('battle.state.shaken'),
    unit.watching && t('battle.state.watching'),
    unit.dugIn && t('battle.state.dugIn'),
    unit.aimTurn !== undefined && unit.aimTurn >= playerTurn && t('battle.state.aiming'),
    unit.pace && t(`battle.state.paces.${unit.pace}`),
    !unit.at && t('battle.state.unplaced'),
  ].filter((text): text is string => typeof text === 'string');
}

export function weaponText(weaponId: string, profileId: string, t: Translate): string {
  const weapon = battleRules.weapons.get(weaponId);
  const profile = weapon?.profiles.find(({ id }) => id === profileId)?.name ?? profileId;
  return t('battle.fire.option', { weapon: weapon?.name ?? weaponId, profile });
}

export function eventText(event: BattleEvent, battle: Pick<Battle, 'forces' | 'units'>, t: Translate): string {
  const name = (id: string) => {
    const unit = battle.units.find((candidate) => candidate.id === id);
    return unit ? `${unitName(unit)} (${'AB'[unit.side]})` : id;
  };
  switch (event.type) {
    case 'turn':
      return t('battle.log.turn', { turn: event.turn, side: sideName(battle, event.side, t) });
    case 'initiative':
      return t('battle.log.initiative', { side: sideName(battle, event.side, t), rolls: event.rolls.map(([a, b]) => `A ${a}, B ${b}`).join(' · ') });
    case 'zone':
      return t('battle.log.zone', { side: sideName(battle, event.side, t) });
    case 'morale':
      return t(`battle.log.morale.${event.result}`, { ...event, unit: name(event.unit) });
    case 'recover':
      return t('battle.log.recover', { ...event, unit: name(event.unit), rolls: event.rolls.join(', ') });
    case 'move':
      return t('battle.log.move', {
        unit: name(event.unit), distance: formatDistance(event.distance), pace: t(`units.detail.movement.${event.pace}`).toLowerCase(),
      });
    case 'action':
      return t('battle.log.action', { unit: name(event.unit), action: t(`battle.action.${event.action}`).toLowerCase() });
    case 'shot':
      return t('battle.log.shot', {
        unit: name(event.unit),
        target: name(event.target),
        weapon: weaponText(event.weapon, event.profile, t),
        distance: formatDistance(event.distance),
        rolls: event.rolls.map((dice) => dice.join('+')).join(', '),
        modifiers: event.modifiers.map(({ key, value }) => `${t(`battle.modifier.${key}`)} ${formatModifier(value)}`).join(', ') || t('battle.log.noModifiers'),
        toHit: event.toHit,
        hits: event.hits,
      });
    case 'jam':
      return t('battle.log.jam', { unit: name(event.unit), weapon: battleRules.weapons.get(event.weapon)?.name ?? event.weapon });
    case 'armour': {
      const { penetration, angle, margin, damage, check } = event;
      const parts = [String(penetration), ...[angle, margin].filter((value) => value !== 0).map(formatModifier)].join(' ');
      const hit = t('battle.log.armour', {
        target: name(event.target), facing: t(`battle.facing.${event.facing}`), total: penetration + angle + margin, parts, armour: event.armour,
      });
      const effect = damage
        ? t('battle.log.penetrated', { ...damage })
        : t(`battle.log.stopped.${check !== undefined && check.roll >= check.need}`, { ...check });
      return `${hit} ${effect}`;
    }
    case 'light':
      return t('battle.log.light', { target: name(event.target), lost: event.lost });
    case 'check':
      return t('battle.log.check', { ...event, target: name(event.target), rolls: event.rolls.join(', '), suppression: formatModifier(event.suppression) });
    case 'lost':
      return t('battle.log.lost', { unit: name(event.unit) });
    case 'end':
      return t('battle.log.end');
  }
}
