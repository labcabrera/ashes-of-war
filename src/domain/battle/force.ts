/**
 * The forces of a battle: which units of a list take part, and where they are placed automatically.
 */
import type { Level } from './opponent/types.ts';
import { commandPost } from '../army/company.ts';
import type { Army, Catalogue } from '../army/types.ts';
import type { BattleMap, Point } from '../map/types.ts';
import type { CommandPost } from '../schema/organisation.ts';
import type { Unit } from '../types.ts';
import { bearing, placeProblem, profileOf } from './field.ts';
import { placeLayout } from './objectives.ts';
import type { Battle, BattleRules, BattleUnit, BattleView, ObjectiveLayout, Side } from './types.ts';

export type LeftOutReason = 'aircraft' | 'medic' | 'indirect' | 'unknown';

/** Units that need rules that do not exist yet. */
export function leftOutReason(unit: Unit | undefined): LeftOutReason | undefined {
  if (!unit) return 'unknown';
  if (unit.type === 'aircraft') return 'aircraft';
  if (unit.keywords?.includes('medic')) return 'medic';
  const isArtillery = unit.type === 'towed-artillery' || unit.type === 'sp-artillery';
  return isArtillery || unit.keywords?.includes('indirect-fire') ? 'indirect' : undefined;
}

export interface Muster {
  /** One for each piece on the table. */
  units: Array<{ unit: Unit; command?: CommandPost }>;
  leftOut: Array<{ unitId: string; count: number; reason: LeftOutReason }>;
  cost: number;
}

export function muster(army: Pick<Army, 'nodes'>, catalogue: Catalogue): Muster {
  const counts = new Map<string, number>();
  const posts = new Map<string, CommandPost[]>();
  for (const node of army.nodes) {
    const { kind, unitId, quantity } = node;
    if (kind !== 'unit' || !unitId) continue;
    counts.set(unitId, (counts.get(unitId) ?? 0) + (quantity ?? 1));
    const post = commandPost(army, node, catalogue);
    if (post) posts.set(unitId, [...(posts.get(unitId) ?? []), post]);
  }
  const result: Muster = { units: [], leftOut: [], cost: 0 };
  for (const [unitId, count] of counts) {
    const unit = catalogue.units.get(unitId);
    const reason = leftOutReason(unit);
    if (reason || !unit) {
      result.leftOut.push({ unitId, count, reason: reason ?? 'unknown' });
      continue;
    }
    // Those with the ability are the first ones of their kind.
    result.units.push(...Array.from({ length: count }, (_, index) => {
      const command = posts.get(unitId)?.[index];
      return { unit, ...(command && { command }) };
    }));
    result.cost += unit.cost * count;
  }
  return result;
}

type ArmyOfBattle = Pick<Army, 'name' | 'player' | 'nodes'>;

export interface NewBattle {
  id: string;
  map: BattleMap;
  armies: [ArmyOfBattle, ArmyOfBattle];
  /** Level of the computer, for the side that it plays. */
  computers?: readonly [Level | undefined, Level | undefined];
  /** Layout of the objectives, and turns of each player. */
  layout?: ObjectiveLayout;
  turns?: number;
  /** State of the dice. */
  dice: number;
  rulesetVersion: string;
}

export function createBattle({ armies, computers, layout, ...start }: NewBattle, catalogue: Catalogue): Battle {
  const musters = armies.map((army) => muster(army, catalogue)) as [Muster, Muster];
  const units = musters.flatMap(({ units: members }, side) =>
    members.map(({ unit, command }, index): BattleUnit => {
      const equals = members.filter((other) => other.unit.id === unit.id).length;
      const number = members.slice(0, index + 1).filter((other) => other.unit.id === unit.id).length;
      return {
        id: `${side}-${index + 1}`,
        unitId: unit.id,
        side: side as Side,
        ...(equals > 1 && { number }),
        ...(command && { command }),
        status: 'ready',
        angle: 0,
        hitPoints: unit.hitPoints * (unit.type === 'infantry' ? unit.baseCount : 1),
        casualties: 0,
        disorder: 0,
        shaken: false,
        bloodied: false,
        alarmed: false,
        failedRecovery: 0,
        watching: false,
        dugIn: false,
        fired: [],
        used: {},
        jammed: {},
      };
    }));
  const force = (side: Side) => {
    const level = computers?.[side];
    return { name: armies[side].name, player: armies[side].player, ...(level && { computer: { level } }), cost: musters[side].cost };
  };
  const battle: Battle = {
    ...start,
    ...(layout && { objectives: placeLayout(layout, start.map) }),
    forces: [force(0), force(1)],
    units,
    first: 0,
    active: 0,
    phase: 'initiative',
    playerTurn: 0,
    log: [],
    savedAt: new Date().toISOString(),
  };
  return { ...battle, units: facingEnemy(battle) };
}

const centreOfZone = ({ map }: BattleView, side: Side): Point => {
  const zone = map.zones[side];
  return { x: zone.x + zone.width / 2, y: zone.y + zone.height / 2 };
};

/** Towards the zone of the enemy, straight along the table. */
export function frontOf(battle: BattleView, side: Side): number {
  const [from, to] = [centreOfZone(battle, side), centreOfZone(battle, side === 0 ? 1 : 0)];
  return (Math.round(bearing(from, to) / 90) * 90) % 360;
}

/** The units, facing the zone of the enemy. */
export const facingEnemy = (battle: BattleView): BattleUnit[] =>
  battle.units.map((unit) => ({ ...unit, angle: frontOf(battle, unit.side) }));

const GAP = 3;

/** Spots of the zone of the side that deploys, from its front to its back, for a number of units. */
function spotsOf(battle: BattleView, count: number): Point[] {
  const side = battle.active;
  const zone = battle.map.zones[side];
  const angle = frontOf(battle, side);
  const isUpright = angle % 180 === 90;
  const [wide, deep] = isUpright ? [zone.width, zone.height] : [zone.height, zone.width];
  const columns = Math.max(1, Math.floor(wide / GAP));
  const rows = Math.max(1, Math.floor(deep / GAP));
  /** With room to spare, the units of a row are spread over the whole width. */
  const perRow = Math.min(columns, Math.max(1, Math.ceil(count / Math.min(rows, 2))));
  const isForward = angle === 0 || angle === 90;
  const at = (across: number, depth: number): Point => {
    const along = isForward ? deep - depth : depth;
    return isUpright ? { x: zone.x + across, y: zone.y + along } : { x: zone.x + along, y: zone.y + across };
  };
  return [perRow, columns].flatMap((perLine) =>
    Array.from({ length: rows }, (_, row) =>
      Array.from({ length: perLine }, (__, column) => at(((column + 0.5) * wide) / perLine, (row + 0.5) * (deep / rows)))).flat());
}

/** A free place for a unit of the side that deploys, leaving room for the rest of its units. */
export const freeSpot = (battle: BattleView, rules: BattleRules, unit: BattleUnit): Point | undefined =>
  spotsOf(battle, battle.units.filter(({ side }) => side === unit.side).length)
    .find((spot) => !placeProblem(battle, rules, unit, spot, unit.angle));

export const isWaiting = (unit: BattleUnit) => unit.status === 'ready' && !unit.at;

/** Next unit to place automatically. Guns and vehicles first: infantry has less trouble with what is left. */
export function nextToPlace(battle: BattleView, rules: BattleRules): BattleUnit | undefined {
  const waiting = battle.units.filter((unit) => unit.side === battle.active && isWaiting(unit));
  return waiting.find((unit) => profileOf(unit, rules).type !== 'infantry') ?? waiting[0];
}
