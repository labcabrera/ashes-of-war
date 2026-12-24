/**
 * useComputer - plays the orders of the computer one by one, each one shown for a moment. It can be paused, and followed order by order.
 */
import { useEffect, useRef, useState } from 'react';
import type { Level } from '../domain/battle/opponent/types';
import { simplestOrder, viewOf } from '../domain/battle/opponent/decide';
import type { Battle, Order } from '../domain/battle/types';
import { COMPUTER_PAUSES, type ComputerSpeed } from '../utils/computerSpeed';
import { createOpponentClient, type OpponentClient } from '../utils/opponentClient';

/** Share of the pause for what is hardly seen on the table. */
const SHORT = 0.4;
/** From here, it is said that it is thinking. */
const SLOW = 500;
/** Orders of a turn that make no sense any more. */
const MOST_ORDERS = 200;

interface Options {
  battle: Battle;
  /** Level of the computer when it has to decide, and nothing else is being shown. */
  level?: Level;
  speed: ComputerSpeed;
  onOrder: (order: Order) => void;
}

export function useComputer({ battle, level, speed, onOrder }: Options) {
  const client = useRef<OpponentClient>(undefined);
  const [answer, setAnswer] = useState<{ battle: Battle; order: Order }>();
  const [slowBattle, setSlowBattle] = useState<Battle>();
  const [isPaused, setIsPaused] = useState(false);
  /** One more order while it is paused. */
  const [isStepping, setIsStepping] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const shownAt = useRef(0);
  const count = useRef({ turn: 0, orders: 0 });
  const follow = useRef(onOrder);
  useEffect(() => {
    follow.current = onOrder;
  });

  useEffect(() => () => {
    client.current?.stop();
    client.current = undefined;
  }, []);

  useEffect(() => {
    if (!level || hasFailed) return undefined;
    let isCurrent = true;
    shownAt.current = performance.now();
    const slow = setTimeout(() => setSlowBattle(battle), SLOW);
    client.current ??= createOpponentClient();
    client.current.ask(viewOf(battle), level).then(
      (order) => isCurrent && setAnswer({ battle, order }),
      () => isCurrent && setHasFailed(true),
    ).finally(() => clearTimeout(slow));
    return () => {
      isCurrent = false;
      clearTimeout(slow);
    };
  }, [battle, level, hasFailed]);

  const order = level && answer?.battle === battle ? answer.order : undefined;
  useEffect(() => {
    if (!order || (isPaused && !isStepping)) return undefined;
    const pause = COMPUTER_PAUSES[speed] * (['next', 'turn', 'pass'].includes(order.type) ? SHORT : 1);
    const timer = setTimeout(() => {
      const { turn, orders } = count.current;
      count.current = turn === battle.playerTurn ? { turn, orders: orders + 1 } : { turn: battle.playerTurn, orders: 1 };
      setIsStepping(false);
      follow.current(count.current.orders > MOST_ORDERS ? simplestOrder(viewOf(battle)) : order);
    }, isStepping ? 0 : Math.max(0, shownAt.current + pause - performance.now()));
    return () => clearTimeout(timer);
  }, [battle, order, isPaused, isStepping, speed]);

  return {
    isThinking: level !== undefined && !order && slowBattle === battle,
    isPaused,
    hasFailed,
    togglePause: () => {
      setIsPaused(!isPaused);
      setIsStepping(false);
    },
    /** Follows only the next order, and stays paused. */
    step: () => {
      setIsPaused(true);
      setIsStepping(true);
    },
    /** Tries again, after it could not start. */
    retry: () => setHasFailed(false),
  };
}
