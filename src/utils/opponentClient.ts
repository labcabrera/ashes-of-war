/**
 * Asks the worker of the computer for its orders. A battle never waits forever: what fails or takes too long is answered with a simple
 * order, and only a worker that cannot start is an error.
 */
import { battleRules } from '../data/battle';
import { opponentLevels } from '../data/opponent';
import { simplestOrder } from '../domain/battle/opponent/decide';
import type { Level } from '../domain/battle/opponent/types';
import type { BattleView, Order } from '../domain/battle/types';
import type { Answer, Question } from '../workers/opponent.worker';

/** Milliseconds to decide an order, and to load the worker. The first movement of a plan looks at the places of every unit. */
export const ORDER_LIMIT: Record<Level, number> = { easy: 5000, normal: 5000, hard: 20_000 };
export const START_LIMIT = 20_000;

const newWorker = () => new Worker(new URL('../workers/opponent.worker.ts', import.meta.url), { type: 'module' });

export interface OpponentClient {
  /** Only the last question is answered. */
  ask: (view: BattleView, level: Level) => Promise<Order>;
  stop: () => void;
}

export function createOpponentClient(create: () => Worker = newWorker): OpponentClient {
  let worker: Worker | undefined;
  let isReady = false;
  let question: { id: number; view: BattleView; level: Level; resolve: (order: Order) => void; reject: (error: Error) => void } | undefined;
  let lastId = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker = undefined;
    isReady = false;
    question = undefined;
  }

  /** The battle goes on with a simple order. */
  function giveUp(why: string) {
    if (!question) return;
    console.warn(`[opponent] Simple order: ${why}`);
    const { view, resolve } = question;
    question = undefined;
    clearTimeout(timer);
    resolve(simplestOrder(view));
  }

  function fail(why: string) {
    const reject = question?.reject;
    stop();
    reject?.(new Error(why));
  }

  function send() {
    if (!worker || !isReady || !question) return;
    const { id, view, level } = question;
    clearTimeout(timer);
    // What goes on thinking is stopped, and the next question starts another worker.
    timer = setTimeout(() => {
      const late = question;
      stop();
      question = late;
      giveUp('it takes too long');
    }, ORDER_LIMIT[level]);
    worker.postMessage({ type: 'ask', id, view, level } satisfies Question);
  }

  function start() {
    worker = create();
    worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      if (data.type === 'ready') {
        isReady = true;
        send();
        return;
      }
      if (data.id !== question?.id) return;
      if (!data.order) {
        giveUp(data.error ?? 'no answer');
        return;
      }
      clearTimeout(timer);
      const { resolve } = question;
      question = undefined;
      resolve(data.order);
    };
    worker.onerror = (event) => {
      event.preventDefault?.();
      if (isReady) giveUp(event.message);
      else fail('The worker cannot start');
    };
    clearTimeout(timer);
    timer = setTimeout(() => fail('The worker does not start'), START_LIMIT);
    worker.postMessage({ type: 'start', rules: battleRules, levels: opponentLevels } satisfies Question);
  }

  return {
    ask: (view, level) => new Promise((resolve, reject) => {
      lastId += 1;
      question = { id: lastId, view, level, resolve, reject };
      if (worker) {
        send();
        return;
      }
      try {
        start();
      } catch (error) {
        fail(String(error));
      }
    }),
    stop,
  };
}
