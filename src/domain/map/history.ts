/**
 * Earlier and later states of what is being edited.
 */
export interface History<T> {
  past: T[];
  present: T;
  future: T[];
}

const MAX_STEPS = 100;

export const startHistory = <T>(present: T): History<T> => ({ past: [], present, future: [] });

export const record = <T>(history: History<T>, next: T): History<T> =>
  JSON.stringify(next) === JSON.stringify(history.present)
    ? history
    : { past: [...history.past, history.present].slice(-MAX_STEPS), present: next, future: [] };

export function undo<T>({ past, present, future }: History<T>): History<T> {
  if (past.length === 0) return { past, present, future };
  return { past: past.slice(0, -1), present: past[past.length - 1]!, future: [present, ...future] };
}

export function redo<T>({ past, present, future }: History<T>): History<T> {
  if (future.length === 0) return { past, present, future };
  return { past: [...past, present], present: future[0]!, future: future.slice(1) };
}
