/**
 * useBattles - the battles saved in the browser, apart from the lists and the maps. The logic is in src/domain/battle;
 * this hook reads and writes them, and reports what could not be read or saved.
 */
import { useRef, useState } from 'react';
import { unitsById } from '../data/catalogue';
import { BATTLES_SCHEMA_VERSION, readBattlesStore, type BattlesStore } from '../domain/battle/store';
import type { Battle } from '../domain/battle/types';
import { downloadJson, downloadText } from '../utils/files';

export const BATTLES_KEY = 'aow:battles';

const storeOf = (battles: Battle[]): BattlesStore => ({ _version: BATTLES_SCHEMA_VERSION, battles });

interface State {
  store: BattlesStore;
  /** Stored text that is not a battle store of a known version. Nothing is saved over it. */
  blockedText?: string;
}

function readStorage(): State {
  const text = localStorage.getItem(BATTLES_KEY);
  if (text === null) return { store: storeOf([]) };
  try {
    const store = readBattlesStore(JSON.parse(text), unitsById);
    if (store) return { store };
  } catch {
    // Not JSON: handled as any other unreadable data.
  }
  return { store: storeOf([]), blockedText: text };
}

export function useBattles() {
  const [state, setState] = useState(readStorage);
  const [saveFailed, setSaveFailed] = useState(false);
  // Always the last state, so that several changes in a row build on each other.
  const latest = useRef(state);

  /** Shows the change even if it cannot be saved. Returns whether it was saved. */
  function save(store: BattlesStore): boolean {
    latest.current = { store };
    setState(latest.current);
    try {
      localStorage.setItem(BATTLES_KEY, JSON.stringify(store));
      setSaveFailed(false);
      return true;
    } catch {
      setSaveFailed(true);
      return false;
    }
  }

  function saveBattles(change: (battles: Battle[]) => Battle[]): boolean {
    const { store, blockedText } = latest.current;
    return blockedText === undefined && save({ ...store, battles: change(store.battles) });
  }

  return {
    battles: state.store.battles,
    saveFailed,
    unreadableCount: state.store.unreadable?.length ?? 0,
    isBlocked: state.blockedText !== undefined,

    addBattle: (battle: Battle) => saveBattles((battles) => [...battles, battle]),
    saveBattle: (changed: Battle) =>
      saveBattles((battles) => battles.map((battle) => (battle.id === changed.id ? { ...changed, savedAt: new Date().toISOString() } : battle))),
    deleteBattle: (id: string) => saveBattles((battles) => battles.filter((battle) => battle.id !== id)),

    downloadUnreadable() {
      const { store, blockedText } = latest.current;
      if (blockedText !== undefined) downloadText('ashes-of-war-unreadable-battles.json', blockedText);
      else downloadJson('ashes-of-war-unreadable-battles.json', store.unreadable);
    },
    discardUnreadable: () => save(storeOf(latest.current.store.battles)),
  };
}
