/**
 * What the objectives add to a place, in points of the battle.
 */
import type { Point } from '../../map/types.ts';
import { distanceBetween, profileOf, type Placed } from '../field.ts';
import { holdersOf, lossPoints, turnsOf } from '../objectives.ts';
import type { BattleRules, BattleUnit, BattleView, Objective } from '../types.ts';
import type { Mind } from './types.ts';

/** Chance of still controlling an objective after the turn of the rival, by how many more units there are. */
const KEEP = [0, 0.5, 0.75, 0.85] as const;
/** What an objective loses for each turn that a unit needs to arrive. */
const LATER = 0.6;

/** Points expected from an objective with some units of each side, at the end of the turn of `side`. */
function stateValue({ rules, view }: Pick<Mind, 'rules' | 'view'>, wasRival: boolean, own: number, rival: number): number {
  const { command, hold, contest } = rules.values.objectives;
  const left = 2 * turnsOf(view, rules) - view.playerTurn;
  const lead = own - rival;
  let value = lead >= 0 && wasRival ? contest : 0;
  // The rival scores as soon as its turn starts.
  if (lead < 0) value -= left > 0 ? command : 0;
  if (lead > 0) value += hold + (left > 1 ? command * KEEP[Math.min(lead, KEEP.length - 1)]! : 0);
  return value;
}

/** Points that a unit adds from a place: those of the objectives in its range, and part of those of the best one that it could go to. */
export function objectiveGain(mind: Mind, view: BattleView, unit: Placed, at: Point): number {
  const { rules } = mind;
  const { objectives = [], held } = view;
  if (objectives.length === 0 || unit.shaken) return 0;
  const others = { units: view.units.filter(({ id }) => id !== unit.id) };
  const { range } = rules.values.objectives;
  const { tactical } = profileOf(unit, rules).movement;
  const pace = Math.max(1, tactical.crossCountry);
  let [here, ahead] = [0, 0];
  objectives.forEach((objective, index) => {
    const holders = holdersOf(others, rules, objective);
    const [own, rival] = unit.side === 0 ? holders : [holders[1], holders[0]];
    const wasRival = held?.[index] !== undefined && held[index] !== null && held[index] !== unit.side;
    const gain = stateValue(mind, wasRival, own + 1, rival) - stateValue(mind, wasRival, own, rival);
    const distance = distanceBetween(at, objective);
    if (distance <= range) here += gain;
    // Units that cannot move are not going anywhere.
    else if (tactical.crossCountry > 0) ahead = Math.max(ahead, gain * LATER ** ((distance - range) / pace));
  });
  return here + ahead;
}

/** Points for destroying a unit, with those of leaving an objective without it. */
export function removalPoints(view: BattleView, rules: BattleRules, target: BattleUnit): number {
  const { objectives } = view;
  if (!objectives) return 0;
  const isNear = ({ x, y }: Objective) => target.at !== undefined && distanceBetween(target.at, { x, y }) <= rules.values.objectives.range;
  return lossPoints(target, rules) + (objectives.some(isNear) ? rules.values.objectives.contest : 0);
}
