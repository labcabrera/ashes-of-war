/**
 * Names of the units of a battle, and texts of what happens in it.
 */
import { computerOf } from '../domain/battle/players';
import { outcomeOf, worthOf, ROLL_PARTS, type DieRequest, type RollPart } from '../domain/battle/dice';
import { battleRules } from '../data/battle';
import { fullHitPoints, type Shot } from '../domain/battle/fire';
import { commandRange, isGun, profileOf } from '../domain/battle/field';
import type { Battle, BattleEvent, BattleUnit, Refusal, Side } from '../domain/battle/types';
import { formatModifier } from './profileFormat';

type Translate = (key: string, options?: Record<string, unknown>) => string;

const isRollPart = (key: RollPart['key']): key is (typeof ROLL_PARTS)[number] => (ROLL_PARTS as readonly string[]).includes(key);

/** Name of something that is added to a die, which says whether the players have added it. */
export function partName({ key, isAdded }: RollPart, t: Translate): string {
  const name = t(isRollPart(key) ? `battle.roll.part.${key}` : `battle.modifier.${key}`);
  return isAdded ? t('battle.roll.added', { name }) : name;
}

export const partHelp = ({ key }: RollPart, t: Translate) => t(isRollPart(key) ? `battle.roll.partHelp.${key}` : `battle.modifierHelp.${key}`);

const numbered = (name: string, { number }: BattleUnit) => (number ? `${name} ${number}` : name);
export const unitName = (unit: BattleUnit) => numbered(profileOf(unit, battleRules).name, unit);
/** For the table, where there is little room. */
export const shortUnitName = (unit: BattleUnit) => numbered(profileOf(unit, battleRules).shortName, unit);
export function sideName(battle: Pick<Battle, 'forces'>, side: Side, t: Translate): string {
  const { name, player } = battle.forces[side];
  const who = computerOf(battle, side) ? t('battle.computer.name') : player;
  return t('battle.sideNamed', { letter: 'AB'[side], name: who ? `${who} (${name})` : name });
}
export const formatDistance = (distance: number) => String(Math.round(distance * 10) / 10);

export const reasonText = ({ reason, by }: Refusal, t: Translate) =>
  t(`battle.reason.${reason}`, { terrain: by && t(`maps.kinds.${by}`) });

const isText = (text: unknown): text is string => typeof text === 'string';

const casualtiesText = (unit: BattleUnit, t: Translate) => {
  const profile = profileOf(unit, battleRules);
  const threshold = isGun(unit, battleRules) && 'casualtiesThreshold' in profile ? profile.casualtiesThreshold : undefined;
  return threshold !== undefined && t('battle.state.casualties', { current: unit.casualties, total: threshold });
};

/** The HQ ability of a unit, with its distance. */
const commandText = (unit: BattleUnit, t: Translate) => {
  const range = commandRange(unit, profileOf(unit, battleRules), battleRules.values);
  return range !== undefined && t(`battle.state.command.${unit.command!}`, { range });
};

const markTexts = (unit: BattleUnit, { playerTurn }: Pick<Battle, 'playerTurn'>, t: Translate) => [
  commandText(unit, t),
  unit.shaken && t('battle.state.shaken'),
  unit.watching && t('battle.state.watching'),
  unit.dugIn && t('battle.state.dugIn'),
  unit.aimTurn !== undefined && unit.aimTurn >= playerTurn && t('battle.state.aiming'),
  unit.pace && t(`battle.state.paces.${unit.pace}`),
  !unit.at && t('battle.state.unplaced'),
];

/** Everything that tells a unit apart from an untouched one. */
export function stateTexts(unit: BattleUnit, battle: Pick<Battle, 'playerTurn'>, t: Translate): string[] {
  if (unit.status !== 'ready') return [t(`battle.state.${unit.status}`)];
  return [
    t('battle.state.hitPoints', { current: unit.hitPoints, total: fullHitPoints(unit, battleRules) }),
    casualtiesText(unit, t),
    unit.disorder > 0 && t('battle.state.disorder', { count: unit.disorder }),
    ...markTexts(unit, battle, t),
  ].filter(isText);
}

/** The same, without what its bars already show. */
export const conditionTexts = (unit: BattleUnit, battle: Pick<Battle, 'playerTurn'>, t: Translate): string[] =>
  (unit.status !== 'ready' ? [t(`battle.state.${unit.status}`)] : [casualtiesText(unit, t), ...markTexts(unit, battle, t)]).filter(isText);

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
      return t(event.command ? 'battle.log.recoverInCommand' : 'battle.log.recover', {
        ...event, unit: name(event.unit), rolls: event.rolls.join(', '), command: event.command && name(event.command),
      });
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
        modifiers: [
          ...event.modifiers.map((modifier) => `${partName(modifier, t)} ${formatModifier(modifier.value)}`),
          ...(event.cover ? [t('battle.log.coverChosen', { cover: t(`maps.cover.${event.cover}`).toLowerCase() })] : []),
        ].join(', ') || t('battle.log.noModifiers'),
        toHit: event.toHit,
        hits: event.hits,
      });
    case 'jam':
      return t('battle.log.jam', { unit: name(event.unit), weapon: battleRules.weapons.get(event.weapon)?.name ?? event.weapon });
    case 'armour': {
      const { penetration, angle, margin, die, damage, check } = event;
      const parts = [
        [String(penetration), ...[angle, margin].filter((value) => value !== 0).map(formatModifier)].join(' '),
        die && t('battle.log.penetrationDie', { roll: die.roll, modifier: formatModifier(die.modifier) }),
      ].filter(Boolean).join(', ');
      const hit = t('battle.log.armour', {
        target: name(event.target), facing: t(`battle.facing.${event.facing}`), total: penetration + angle + margin + (die ? die.roll + die.modifier : 0), parts, armour: event.armour,
      });
      const effect = damage
        ? t(`battle.log.${damage.destroys ? 'destroyed' : damage.isCritical ? 'critical' : 'penetrated'}`, { disorder: 1, ...damage })
        : t(`battle.log.stopped.${check !== undefined && check.roll >= check.need}`, { ...check });
      return `${hit} ${effect}`;
    }
    case 'light':
      return t('battle.log.light', { target: name(event.target), lost: event.lost });
    case 'check': {
      const { saves } = event;
      const check = t('battle.log.check', { ...event, target: name(event.target), rolls: event.rolls.join(', '), suppression: formatModifier(event.suppression) });
      if (!saves) return check;
      return `${check} ${t('battle.log.saved', { rolls: saves.rolls.join(', '), need: saves.need, count: saves.rolls.filter((roll) => roll >= saves.need).length })}`;
    }
    case 'lost':
      return t('battle.log.lost', { unit: name(event.unit) });
    case 'score':
      return t(`battle.log.score.${event.reason}`, {
        side: sideName(battle, event.side, t),
        points: event.points,
        ...(event.reason === 'destroyed'
          ? { unit: name(event.unit) }
          : { objectives: event.objectives.map((number) => t('battle.log.objective', { number })).join(', ') }),
      });
    case 'end':
      return t('battle.log.end');
  }
}

/** What an attack has done, without repeating its dice. */
export function attackTexts(events: BattleEvent[], battle: Pick<Battle, 'forces' | 'units'>, t: Translate): string[] {
  return events.map((event) => (event.type === 'shot' ? t('battle.roll.hits', { count: event.hits }) : eventText(event, battle, t)));
}

/** The unit or side that rolls a die. */
export function dieName(battle: Battle, { unit: id, side }: DieRequest, t: Translate): string {
  const unit = battle.units.find((candidate) => candidate.id === id);
  return side !== undefined ? sideName(battle, side, t) : unit ? unitName(unit) : '';
}

/** What a group of dice has given: how many pass, or the results with their bonus. */
export function rollSummary(dice: DieRequest[], values: number[], t: Translate): string {
  if (dice[0]?.need === undefined) {
    const results = values.map((value, index) => {
      const die = dice[index]!;
      const rolled = die.isD3 ? t('battle.roll.halved', { value, half: worthOf({ isD3: true }, value) }) : value;
      return die.bonus ? `${rolled} ${die.bonus < 0 ? '-' : '+'} ${Math.abs(die.bonus)} = ${worthOf(die, value)}` : rolled;
    });
    return t('battle.roll.results', { results: results.join(', ') });
  }
  const outcomes = dice.map((die, index) => outcomeOf(die, values[index]!));
  const passed = outcomes.filter((outcome) => outcome === 'pass').length;
  const repeated = outcomes.filter((outcome) => outcome === 'again').length;
  return [t('battle.roll.passed', { count: passed, total: dice.length }), repeated > 0 && t('battle.roll.repeated', { count: repeated })].filter(Boolean).join('. ');
}

/** Distance and chance to hit of a shot, with its best way of shooting. */
export const chanceText = ({ distance, chance }: Shot, t: Translate) =>
  t('battle.fire.chance', { distance: formatDistance(distance), chance: Math.round(chance * 100) });
