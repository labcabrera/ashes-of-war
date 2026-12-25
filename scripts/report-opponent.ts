/**
 * Plays battles between two levels of the computer, with equal lists and changing sides, and reports who wins. `still` is a player
 * that shoots well but never moves. A player can also be a JSON file with some weights, which are tried over those of the normal level.
 *
 * Usage: pnpm run report:opponent <player> <player> [battles] [first dice] [layout]
 * Without a layout of src/data/objectives.json, each battle has one, by turns. Weights chosen with some dice have to be confirmed with others.
 */
import { globSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { createBattle } from '../src/domain/battle/force.ts';
import { createMind, decide, decidingSide, simplestOrder, viewOf } from '../src/domain/battle/opponent/decide.ts';
import { opponentSchema } from '../src/domain/battle/opponent/schema.ts';
import { LEVELS, type Level, type Weights } from '../src/domain/battle/opponent/types.ts';
import { follows } from '../src/domain/battle/orders.ts';
import { isRefusal, type Battle, type BattleRules, type BattleView, type ObjectiveLayout, type Order, type Side } from '../src/domain/battle/types.ts';
import type { BattleMap } from '../src/domain/map/types.ts';
import { deriveCatalogue } from '../src/domain/ruleset/derive.ts';
import type { UnitEntry, WeaponEntry } from '../src/domain/types.ts';

const PLAYERS: readonly string[] = [...LEVELS, 'still'];

/** Each one plays against itself, so only the decisions matter. */
const LISTS: string[][] = [
  ['german-panzer-iv-g', 'german-panzer-iv-g', 'german-stug-iii-g', 'german-7.5-cm-pak-40', 'german-wehrmacht-grenadier-squad', 'german-wehrmacht-grenadier-squad', 'german-wehrmacht-grenadier-squad', 'german-mg42-team'],
  ['soviet-union-t-34-76-1942', 'soviet-union-t-34-76-1942', 'soviet-union-t-34-85', 'soviet-union-company-command', 'soviet-union-rifle-squad', 'soviet-union-rifle-squad', 'soviet-union-assault-squad', 'soviet-union-heavy-mg-team'],
  ['german-tiger-i', 'german-panzer-iv-g', 'german-kompanietrupp', 'german-wehrmacht-grenadier-squad', 'german-wehrmacht-grenadier-squad', 'german-mg42-team'],
  ['united-states-m4-sherman', 'united-states-m4-sherman', 'united-states-57mm-m1', 'united-states-company-headquarters', 'united-states-rifle-squad', 'united-states-rifle-squad', 'united-states-bazooka-team', 'united-states-light-mg-team'],
];

interface Job { players: [string, string]; games: number[]; dice: number; layout?: string }
interface Result { game: number; points: number; pointsLost: number; winner?: 0 | 1; destroyed: number; lost: number; orders: number; refused: number; slowest: number; thinking: number }

const read = <T>(pattern: string) => globSync(pattern).sort().map((file) => JSON.parse(readFileSync(file, 'utf8')) as T);
const one = <T>(file: string) => JSON.parse(readFileSync(file, 'utf8')) as T;

function loadRules(): BattleRules {
  const units = ['infantry', 'vehicles', 'towed'].flatMap((kind) => read<UnitEntry>(`src/data/${kind}/*/*.json`));
  const catalogue = deriveCatalogue({ units, weapons: read<WeaponEntry>('src/data/weapons/*/*.json') }, one('src/data/ruleset.json'));
  return {
    values: one('src/data/battle.json'), terrain: one<{ kinds: BattleRules['terrain'] }>('src/data/terrain.json').kinds,
    units: new Map(catalogue.units.map((unit) => [unit.id, unit])), weapons: new Map(catalogue.weapons.map((weapon) => [weapon.id, weapon])),
  };
}

function playGames({ players, games, dice, layout }: Job): Result[] {
  const rules = loadRules();
  const { status, levels } = opponentSchema.parse(one('src/data/opponent.json'));
  const weightsOf = (player: string): Weights => {
    if (player.endsWith('.json')) return opponentSchema.parse({ status, levels: { ...levels, normal: { ...levels.normal, ...one<object>(player) } } }).levels.normal;
    return levels[player === 'still' ? 'normal' : player as Level];
  };
  const maps = read<Omit<BattleMap, 'name' | 'savedAt'>>('src/data/maps/*.json');
  const layouts = one<{ layouts: ObjectiveLayout[] }>('src/data/objectives.json').layouts.filter(({ id }) => layout === undefined || id === layout);
  const minds = players.map((player) => createMind(rules, weightsOf(player)));
  const ask = (index: 0 | 1, view: BattleView): Order =>
    (players[index] === 'still' && view.phase === 'movement' && !view.reaction ? { type: 'next' } : decide(view, minds[index]!));

  return games.map((game) => {
    // Each pair of battles only changes the sides.
    const pair = Math.floor(game / 2);
    const first = (game % 2) as Side;
    const list = { name: 'List', nodes: LISTS[Math.floor(pair / maps.length) % LISTS.length]!.map((unitId, index) => ({ id: String(index), kind: 'unit' as const, label: '', parentId: null, unitId, quantity: 1 })) };
    let battle: Battle = createBattle({ id: `game-${pair}`, map: { ...maps[pair % maps.length]!, name: 'Map', savedAt: '' }, armies: [list, list], layout: layouts[(pair + Math.floor(pair / maps.length) + Math.floor(pair / (maps.length * LISTS.length))) % layouts.length], dice: dice + pair, rulesetVersion: '' }, { units: rules.units, companies: new Map() });
    const result: Result = { game, points: 0, pointsLost: 0, destroyed: 0, lost: 0, orders: 0, refused: 0, slowest: 0, thinking: 0 };
    while (battle.phase !== 'finished') {
      const view = viewOf(battle);
      const start = performance.now();
      const order = ask(decidingSide(view) === first ? 0 : 1, view);
      const time = performance.now() - start;
      result.slowest = Math.max(result.slowest, time);
      result.thinking += time;
      result.orders += 1;
      if (result.orders > 3000) throw new Error('The battle does not end');
      let next = follows(battle, order, rules);
      if (isRefusal(next)) {
        result.refused += 1;
        next = follows(battle, simplestOrder(view), rules);
      }
      battle = next as Battle;
    }
    const { destroyed, winner, points = [0, 0] } = battle.result!;
    [result.points, result.pointsLost] = first === 0 ? points : [points[1], points[0]];
    result.destroyed = destroyed[first] / battle.forces[0].cost;
    result.lost = destroyed[first === 0 ? 1 : 0] / battle.forces[0].cost;
    if (winner !== undefined) result.winner = winner === first ? 0 : 1;
    return result;
  });
}

async function main() {
  const [a, b, count = '64', firstDice = '1000', layout] = process.argv.slice(2);
  const isPlayer = (name?: string): name is string => name !== undefined && (PLAYERS.includes(name) || name.endsWith('.json'));
  const layoutIds = one<{ layouts: ObjectiveLayout[] }>('src/data/objectives.json').layouts.map(({ id }) => id);
  const [total, dice] = [Number(count), Number(firstDice)];
  if (!isPlayer(a) || !isPlayer(b) || !Number.isInteger(total) || total < 1 || !Number.isInteger(dice) || (layout !== undefined && !layoutIds.includes(layout))) {
    console.error(`Usage: pnpm run report:opponent <player> <player> [battles] [first dice] [layout]\nPlayers: ${PLAYERS.join(', ')}, or a JSON file with weights\nLayouts: ${layoutIds.join(', ')}`);
    process.exit(2);
  }
  // Half of the computer is left free.
  const workers = Math.max(1, Math.min(total, Math.floor(availableParallelism() / 2)));
  const results = (await Promise.all(Array.from({ length: workers }, (_, worker) => new Promise<Result[]>((resolve, reject) => {
    const games = Array.from({ length: total }, (__, game) => game).filter((game) => Math.floor(game / 2) % workers === worker);
    new Worker(fileURLToPath(import.meta.url), { workerData: { players: [a, b], games, dice, layout } satisfies Job }).on('message', resolve).on('error', reject);
  })))).flat();

  const sum = (value: (result: Result) => number) => results.reduce((all, result) => all + value(result), 0);
  const won = (side?: 0 | 1) => results.filter(({ winner }) => winner === side).length;
  const percent = (value: number) => `${Math.round(100 * value)} %`;
  console.log(`${a} against ${b}, ${results.length} battles`);
  console.log(`  won ${won(0)}, drawn ${won()}, lost ${won(1)} (${percent(won(0) / Math.max(1, won(0) + won(1)))} of those not drawn)`);
  console.log(`  scores ${(sum(({ points }) => points) / results.length).toFixed(1)} points and the other ${(sum(({ pointsLost }) => pointsLost) / results.length).toFixed(1)}`);
  console.log(`  destroys ${percent(sum(({ destroyed }) => destroyed) / results.length)} of the enemy and loses ${percent(sum(({ lost }) => lost) / results.length)}`);
  // Battles of a pair only change the sides, so what one side of the map gives is taken out.
  const pairs = Array.from({ length: Math.floor(total / 2) }, (_, pair) => results.filter(({ game }) => Math.floor(game / 2) === pair));
  const gains = pairs.map((pair) => pair.reduce((all, { destroyed, lost }) => all + destroyed - lost, 0) / pair.length);
  const estimate = (values: number[]) => {
    const mean = values.reduce((all, value) => all + value, 0) / values.length;
    return { mean, error: Math.sqrt(values.reduce((all, value) => all + (value - mean) ** 2, 0) / Math.max(1, values.length - 1) / values.length) };
  };
  const { mean, error } = estimate(gains);
  // With fewer battles, it tells two players apart better than who wins.
  const margin = estimate(pairs.map((pair) => pair.reduce((all, { points, pointsLost }) => all + points - pointsLost, 0) / pair.length));
  if (gains.length > 1) console.log(`  difference of ${margin.mean.toFixed(1)} points for each battle, with an error of ${margin.error.toFixed(1)}`);
  if (gains.length > 1) console.log(`  difference of ${(100 * mean).toFixed(1)} points of every 100 of cost, with an error of ${(100 * error).toFixed(1)}`);
  const maps = globSync('src/data/maps/*.json').sort();
  const share = (name: string, group: Result[]) => {
    const [wins, losses] = [0, 1].map((side) => group.filter(({ winner }) => winner === side).length) as [number, number];
    const gain = group.reduce((all, { destroyed, lost }) => all + destroyed - lost, 0) / Math.max(1, group.length);
    const margin = group.reduce((all, { points, pointsLost }) => all + points - pointsLost, 0) / Math.max(1, group.length);
    return `    ${name}: ${wins} / ${group.length - wins - losses} / ${losses}, ${margin.toFixed(1)} points, ${(100 * gain).toFixed(1)} of every 100 of cost`;
  };
  console.log('  by list and by map, won / drawn / lost:');
  LISTS.forEach((list, index) => console.log(share(list[0]!, results.filter(({ game }) => Math.floor(Math.floor(game / 2) / maps.length) % LISTS.length === index))));
  maps.forEach((map, index) => console.log(share(map.split('/').pop()!, results.filter(({ game }) => Math.floor(game / 2) % maps.length === index))));
  console.log(`  ${Math.round(sum(({ orders }) => orders) / results.length)} orders for each battle, ${sum(({ refused }) => refused)} refused`);
  console.log(`  ${Math.round(sum(({ thinking }) => thinking) / sum(({ orders }) => orders))} ms for each order, ${Math.round(Math.max(...results.map(({ slowest }) => slowest)))} ms the slowest one`);
}

if (isMainThread) await main();
else parentPort!.postMessage(playGames(workerData as Job));
