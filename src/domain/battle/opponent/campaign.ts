/**
 * What is left of the battle on paper, without dice: from where the units would be, each side goes to the objectives by turns, with the
 * time that the real terrain takes, and the points are those of the rules. It compares plans, so what matters is the difference between them.
 */
import { terrainAt } from '../../map/geometry.ts';
import type { Point } from '../../map/types.ts';
import { distanceBetween, isInfantry, profileOf, type Placed } from '../field.ts';
import { turnsOf } from '../objectives.ts';
import { fullHitPoints } from '../fire.ts';
import { MAX_DISORDER, type BattleRules, type BattleUnit, type Side } from '../types.ts';
import type { CampaignWeights, Mind } from './types.ts';
import { averageShot } from './average.ts';
import { asCombat, choicesOf, rested } from './worth.ts';

/** Inches between the points of the grid. */
const STEP = 1;
/** Inches between two units whose shots are valued, as a usual distance. */
const USUAL = 20;

/** The way of a kind of unit to an objective: turns from each point, and the point that is reached in one turn, when it is known. */
interface Way { turns: Float32Array; next: Int32Array; parent: Int32Array }

/** Everything that stays the same during a battle. */
export interface Atlas {
  columns: number;
  rows: number;
  /** By kind of unit, one for each objective. */
  ways: Map<string, Way[]>;
  /** Chance that a turn of shots of a kind of unit leaves another one out. */
  wear: Map<string, number>;
  ground: string[];
}

export function atlasOf(mind: Mind): Atlas {
  const { view, rules, atlases } = mind;
  const known = atlases.get(view.id);
  if (known) return known;
  const [columns, rows] = [Math.floor(view.map.width / STEP) + 1, Math.floor(view.map.height / STEP) + 1];
  const ground = Array.from({ length: columns * rows }, (_, index) => terrainAt(view.map, { x: (index % columns) * STEP, y: Math.floor(index / columns) * STEP }, rules.terrain).movement);
  const atlas: Atlas = { columns, rows, ways: new Map(), wear: new Map(), ground };
  atlases.set(view.id, atlas);
  return atlas;
}

/** Turns from every point to the range of an objective, with the pace that a unit uses to arrive. */
function wayTo({ columns, rows, ground }: Atlas, speeds: Record<string, number>, objective: Point, range: number): Way {
  const turns = new Float32Array(columns * rows).fill(Infinity);
  const parent = new Int32Array(columns * rows).fill(-1);
  const slowness = ground.map((kind) => (kind === 'impassable' || !speeds[kind] ? Infinity : 1 / speeds[kind]));
  const fastest = Math.max(...Object.values(speeds));
  // Points by the turns that they take, in short steps.
  const bucket = 0.25 / Math.max(1, fastest);
  const queue: number[][] = [];
  const add = (index: number) => (queue[Math.floor(turns[index]! / bucket)] ??= []).push(index);
  for (let index = 0; index < turns.length; index += 1) {
    if (slowness[index]! < Infinity && distanceBetween({ x: (index % columns) * STEP, y: Math.floor(index / columns) * STEP }, objective) <= range - STEP / 2) {
      turns[index] = 0;
      add(index);
    }
  }
  for (let step = 0; step < queue.length; step += 1) {
    for (const index of queue[step] ?? []) {
      if (Math.floor(turns[index]! / bucket) < step) continue;
      const [column, row] = [index % columns, Math.floor(index / columns)];
      for (let y = Math.max(0, row - 1); y <= Math.min(rows - 1, row + 1); y += 1) {
        for (let x = Math.max(0, column - 1); x <= Math.min(columns - 1, column + 1); x += 1) {
          const other = y * columns + x;
          const length = x !== column && y !== row ? Math.SQRT2 * STEP : STEP;
          const cost = Math.fround(turns[index]! + (length * (slowness[index]! + slowness[other]!)) / 2);
          if (cost >= turns[other]!) continue;
          turns[other] = cost;
          parent[other] = index;
          add(other);
        }
      }
    }
  }
  return { turns, parent, next: new Int32Array(columns * rows).fill(-1) };
}

const cellOf = ({ columns, rows }: Atlas, { x, y }: Point) =>
  Math.min(rows - 1, Math.max(0, Math.round(y / STEP))) * columns + Math.min(columns - 1, Math.max(0, Math.round(x / STEP)));

/** Vehicles need a turn of movement before dashing, so they are counted at cruise. */
function waysOf(mind: Mind, atlas: Atlas, unit: BattleUnit): Way[] {
  const known = atlas.ways.get(unit.unitId);
  if (known) return known;
  const { movement } = profileOf(unit, mind.rules);
  const speeds = isInfantry(unit, mind.rules) ? movement.dash : movement.cruise;
  const ways = (mind.view.objectives ?? []).map((objective) => wayTo(atlas, speeds, objective, mind.rules.values.objectives.range));
  atlas.ways.set(unit.unitId, ways);
  return ways;
}

/** Where a unit is after a turn towards an objective. */
function advance({ turns, next, parent }: Way, from: number): number {
  if (next[from]! >= 0) return next[from]!;
  let at = from;
  while (parent[at]! >= 0 && turns[from]! - turns[parent[at]!]! <= 1) at = parent[at]!;
  next[from] = at;
  return at;
}

/** Chance that a turn of shots between two kinds of units, in the open and at a usual distance, leaves the target out of the battle. */
function wearOf(mind: Mind, atlas: Atlas, { unit }: Pick<Piece, 'unit'>, { unit: target }: Pick<Piece, 'unit'>): number {
  const key = `${unit.unitId}/${target.unitId}`;
  const known = atlas.wear.get(key);
  if (known !== undefined) return known;
  const fresh = (other: BattleUnit, x: number, angle: number): Placed => {
    const { hitPoints } = profileOf(other, mind.rules);
    return { ...rested({ ...other, at: { x, y: 0 } }), angle, hitPoints: hitPoints ?? other.hitPoints, casualties: 0, disorder: 0, shaken: false, dugIn: false, used: {}, jammed: {} };
  };
  const [own, other] = [fresh(unit, 0, 0), fresh(target, USUAL, 150)];
  const view = { ...asCombat(mind.view), units: [own, other], map: { ...mind.view.map, elements: [] } };
  const bare = { ...mind, dangers: undefined };
  const { left, disorder } = choicesOf(bare, view, own, [other]).reduce((all, { weapon, profile, isFull }) => {
    const average = averageShot(view, mind.rules, own, { weapon, profile, target: other, isFull }, mind.memory)!;
    return { left: all.left * (1 - average.destroyed) * (1 - average.lost / 3), disorder: all.disorder + average.disorder };
  }, { left: 1, disorder: 0 });
  const value = 1 - left * (1 - Math.min(1, disorder / 6) / 3);
  atlas.wear.set(key, value);
  return value;
}

/** A unit on paper. `turns` are those to each objective from `cell`. */
interface Piece { unit: BattleUnit; at: Point; side: Side; ways: Way[]; cell: number; strength: number; frailty: number; /** Chance of being where the model has sent it. */ presence: number; column: number; row: number }

export interface Campaign {
  /**
   * Points that a side would win over the other until the end of the battle, if its units were at some places at the end of this movement.
   * `left` has what is expected to be left of each enemy after the shots of this turn, when they are known.
   */
  valueOf: (places: ReadonlyMap<string, Point>, options?: { without?: string; left?: ReadonlyMap<string, number> }) => number;
  /** Turns of a unit from a place to each objective. */
  turnsFrom: (unit: BattleUnit, at: Point) => number[];
}

/** How much more a unit suffers for what it has already lost. */
const frailtyOf = (unit: BattleUnit, rules: BattleRules) => Math.min(3, fullHitPoints(unit, rules) / Math.max(1, unit.hitPoints));

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Prepares the battle on paper from the turn of `side`, which is moving or shooting, or before the first turn. Nothing in it changes with
 * the plans. `assumed` has the places of the units that are not on the table yet.
 */
export function campaignOf(mind: Mind, side: Side, weights: CampaignWeights, assumed?: ReadonlyMap<string, Point>): Campaign {
  const { view, rules } = mind;
  const atlas = atlasOf(mind);
  const { columns } = atlas;
  const objectives = view.objectives ?? [];
  const count = objectives.length;
  const { command, hold, contest, range } = rules.values.objectives;
  const last = 2 * turnsOf(view, rules);
  const pieces = view.units.flatMap((unit): Piece[] => {
    const at = unit.at ?? assumed?.get(unit.id);
    return unit.status === 'ready' && at ? [{ unit, at, side: unit.side, ways: waysOf(mind, atlas, unit), cell: 0, strength: 0, presence: 1, frailty: frailtyOf(unit, rules), column: 0, row: 0 }] : [];
  });
  const wear = pieces.map((shooter) => pieces.map((target) => (weights.wear === 0 || shooter.side === target.side ? 0 : weights.wear * wearOf(mind, atlas, shooter, target))));
  /** Whether each unit is in the range of each objective. */
  const isIn = pieces.map(() => new Array<boolean>(count).fill(false));
  const lead = new Float64Array(count);
  /** Turns until the units that are on their way arrive, as leads to come. */
  const coming = new Float64Array(count);
  const held: [Float64Array, Float64Array] = [new Float64Array(count), new Float64Array(count)];

  const moveTo = (piece: Piece, cell: number) => {
    piece.cell = cell;
    piece.column = cell % columns;
    piece.row = Math.floor(cell / columns);
  };

  /** Lead of side `of` at each objective. */
  function countLeads(of: Side) {
    lead.fill(0);
    pieces.forEach((piece, index) => {
      for (let j = 0; j < count; j += 1) if (isIn[index]![j]) lead[j]! += (piece.side === of ? 1 : -1) * piece.strength * piece.presence;
    });
  }

  /** What a lead at an objective is worth at the end of a movement, for who moves. */
  function worthOfLead(value: number, wasRival: number, left: number): number {
    const own = clamp(value);
    const rival = clamp(-value);
    // The rival can still come: a longer lead is safer.
    const kept = value <= 0 ? 0 : value >= 1 ? 1 - (1 - weights.keep) ** value : value * weights.keep;
    return hold * own + contest * wasRival * (1 - rival) - (left > 0 ? command * rival : 0) + (left > 1 ? command * kept : 0);
  }

  /** Each unit goes where it adds the most, those that are nearer first. */
  function move(of: Side, left: number) {
    countLeads(of);
    coming.fill(0);
    const rivalHeld = held[of === 0 ? 1 : 0];
    const order: Array<{ index: number; nearest: number }> = [];
    pieces.forEach((piece, index) => {
      if (piece.side !== of || piece.strength <= 0.05) return;
      let nearest = Infinity;
      for (let j = 0; j < count; j += 1) nearest = Math.min(nearest, piece.ways[j]!.turns[piece.cell]!);
      if (nearest < Infinity) order.push({ index, nearest });
      // It leaves where it is, and may choose to come back to it.
      for (let j = 0; j < count; j += 1) if (isIn[index]![j]) lead[j]! -= piece.strength * piece.presence;
    });
    order.sort((a, b) => a.nearest - b.nearest || a.index - b.index);
    for (const { index } of order) {
      const piece = pieces[index]!;
      let best = { value: -Infinity, objective: 0 };
      for (let j = 0; j < count; j += 1) {
        const turns = isIn[index]![j] ? 0 : piece.ways[j]!.turns[piece.cell]!;
        if (turns === Infinity || (turns > 1 && (turns - 1) * 2 >= left)) continue;
        const base = lead[j]! + (turns > 1 ? coming[j]! : 0);
        const there = piece.strength * (turns === 0 ? piece.presence : weights.arrive);
        const gain = worthOfLead(base + there, rivalHeld[j]!, left) - worthOfLead(base, rivalHeld[j]!, left);
        // With the same, it stays where it is.
        const value = gain * (turns > 1 ? weights.later ** Math.ceil(turns - 1) : 1) + (turns === 0 ? weights.effort : 0) - 0.001 * turns;
        if (value > best.value) best = { value, objective: j };
      }
      if (best.value === -Infinity) continue;
      const j = best.objective;
      if (isIn[index]![j]) piece.presence = 1 - (1 - piece.presence) * (1 - weights.arrive);
      else {
        moveTo(piece, advance(piece.ways[j]!, piece.cell));
        piece.presence = weights.arrive;
      }
      for (let other = 0; other < count; other += 1) {
        isIn[index]![other] = piece.ways[other]!.turns[piece.cell] === 0 || (other === j && isIn[index]![j]!);
        if (isIn[index]![other]) lead[other]! += piece.strength * piece.presence;
      }
      if (!isIn[index]![j]) coming[j]! += piece.strength * piece.presence;
    }
  }

  /** The shots of a side wear down first those that hold objectives. */
  function shoot(of: Side) {
    if (weights.wear === 0) return;
    pieces.forEach((shooter, index) => {
      if (shooter.side !== of || shooter.strength <= 0.05) return;
      let best = { value: 0, target: -1 };
      pieces.forEach((target, other) => {
        if (target.side === of || target.strength <= 0.05) return;
        const [dx, dy] = [target.column - shooter.column, target.row - shooter.row];
        if (dx * dx + dy * dy > (weights.range * weights.range) / (STEP * STEP)) return;
        const value = wear[index]![other]! * target.strength * (isIn[other]!.some(Boolean) ? weights.focus : 1);
        if (value > best.value) best = { value, target: other };
      });
      if (best.target < 0) return;
      const target = pieces[best.target]!;
      target.strength *= Math.max(0, 1 - wear[index]![best.target]! * target.frailty * shooter.strength);
    });
  }

  function valueOf(places: ReadonlyMap<string, Point>, { without, left }: { without?: string; left?: ReadonlyMap<string, number> } = {}): number {
    pieces.forEach((piece, index) => {
      const { unit } = piece;
      const at = places.get(unit.id) ?? piece.at;
      moveTo(piece, cellOf(atlas, at));
      piece.presence = 1;
      piece.strength = unit.id === without ? 0 : unit.shaken ? weights.shaken : 1 - weights.worn * (unit.disorder / MAX_DISORDER) ** 2;
      objectives.forEach((objective, j) => {
        isIn[index]![j] = !unit.shaken && distanceBetween(at, objective) <= range;
      });
    });
    const rival: Side = side === 0 ? 1 : 0;
    objectives.forEach((_, j) => {
      held[side][j] = view.held?.[j] === side ? 1 : 0;
      held[rival][j] = view.held?.[j] === rival ? 1 : 0;
    });

    let [value, share] = [0, 1];
    // Before the first turn, it starts with the side that has the initiative.
    let of = view.playerTurn === 0 ? view.first : side;
    for (let turn = Math.max(1, view.playerTurn); turn <= last; turn += 1) {
      const sign = of === side ? 1 : -1;
      const other: Side = of === 0 ? 1 : 0;
      if (turn > view.playerTurn) {
        countLeads(of);
        for (let j = 0; j < count; j += 1) {
          held[of][j] = clamp(lead[j]!);
          held[other][j] = clamp(-lead[j]!);
          value += sign * share * command * held[of][j]!;
        }
        move(of, last - turn);
      }
      if (left && turn <= view.playerTurn) for (const piece of pieces) piece.strength *= left.get(piece.unit.id) ?? 1;
      else shoot(of);
      countLeads(of);
      for (let j = 0; j < count; j += 1) value += sign * share * (hold * clamp(lead[j]!) + contest * held[other][j]! * (1 - clamp(-lead[j]!)));
      of = other;
      share *= weights.trust;
    }
    return value;
  }

  return {
    valueOf,
    turnsFrom: (unit, at) => {
      const ways = waysOf(mind, atlas, unit);
      const cell = cellOf(atlas, at);
      return objectives.map((objective, j) => (distanceBetween(at, objective) <= range ? 0 : Math.max(0.05, ways[j]!.turns[cell]!)));
    },
  };
}
