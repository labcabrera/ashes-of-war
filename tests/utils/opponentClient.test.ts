import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Battle } from '../../src/domain/battle/types';
import { createOpponentClient, ORDER_LIMIT, START_LIMIT } from '../../src/utils/opponentClient';
import type { Answer, Question } from '../../src/workers/opponent.worker';
import { scene, T34, TIGER } from '../domain/battle/helpers';

/** A worker that only answers when the test says so. */
class FakeWorker {
  onmessage?: (event: { data: Answer }) => void;
  onerror?: (event: { message: string }) => void;
  sent: Question[] = [];
  isTerminated = false;
  postMessage(question: Question) { this.sent.push(question); }
  terminate() { this.isTerminated = true; }
  answer(data: Answer) { this.onmessage?.({ data }); }
}

const battle: Battle = scene('combat', [{ unitId: TIGER, side: 0, at: { x: 10, y: 10 } }, { unitId: T34, side: 1, at: { x: 40, y: 10 } }]);
const shoot = { type: 'shoot', unit: '0-1', weapon: 0, profile: 'apcbc', target: '1-1' } as const;
let workers: FakeWorker[];
const client = () => createOpponentClient(() => {
  const worker = new FakeWorker();
  workers.push(worker);
  return worker as unknown as Worker;
});

beforeEach(() => {
  workers = [];
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('gives the rules once, and then a question for each order', async () => {
  const { ask } = client();
  const first = ask(battle, 'easy');
  const [worker] = workers as [FakeWorker];
  expect(worker.sent.map(({ type }) => type)).toEqual(['start']);
  worker.answer({ type: 'ready' });
  expect(worker.sent[1]).toMatchObject({ type: 'ask', id: 1, level: 'easy' });
  worker.answer({ type: 'order', id: 1, order: shoot });
  await expect(first).resolves.toEqual(shoot);

  const second = ask(battle, 'easy');
  worker.answer({ type: 'order', id: 1, order: { type: 'pass' } });
  worker.answer({ type: 'order', id: 2, order: shoot });
  await expect(second).resolves.toEqual(shoot);
  expect(workers).toHaveLength(1);
});

it('goes on with a simple order when it fails or takes too long, and then starts again', async () => {
  const { ask } = client();
  const failed = ask(battle, 'normal');
  workers[0]!.answer({ type: 'ready' });
  workers[0]!.answer({ type: 'order', id: 1, error: 'wrong' });
  await expect(failed).resolves.toEqual({ type: 'next' });

  const late = ask(battle, 'normal');
  vi.advanceTimersByTime(ORDER_LIMIT.normal);
  await expect(late).resolves.toEqual({ type: 'next' });
  expect(workers[0]!.isTerminated).toBe(true);
  void ask(battle, 'normal');
  expect(workers).toHaveLength(2);
});

it('says when it cannot start', async () => {
  const broken = client().ask(battle, 'normal');
  workers[0]!.onerror?.({ message: '' });
  await expect(broken).rejects.toThrow();
  const silent = client().ask(battle, 'normal');
  vi.advanceTimersByTime(START_LIMIT);
  await expect(silent).rejects.toThrow();
  await expect(createOpponentClient(() => { throw new Error('no workers'); }).ask(battle, 'normal')).rejects.toThrow('no workers');
});
