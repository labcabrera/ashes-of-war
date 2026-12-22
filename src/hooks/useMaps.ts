/**
 * useMaps - the maps saved in the browser, apart from the lists. The logic is in src/domain/map; this hook reads and
 * writes them, and reports what could not be read or saved.
 */
import { useRef, useState } from 'react';
import { copyMap } from '../domain/map/edit';
import { MAPS_SCHEMA_VERSION, readMapsStore, type MapsStore } from '../domain/map/store';
import type { BattleMap } from '../domain/map/types';
import { downloadJson, downloadText } from '../utils/files';

export const MAPS_KEY = 'aow:maps';

const storeOf = (maps: BattleMap[]): MapsStore => ({ _version: MAPS_SCHEMA_VERSION, maps });

interface State {
  store: MapsStore;
  /** Stored text that is not a map store of a known version. Nothing is saved over it. */
  blockedText?: string;
}

function readStorage(): State {
  const text = localStorage.getItem(MAPS_KEY);
  if (text === null) return { store: storeOf([]) };
  try {
    const store = readMapsStore(JSON.parse(text));
    if (store) return { store };
  } catch {
    // Not JSON: handled as any other unreadable data.
  }
  return { store: storeOf([]), blockedText: text };
}

const fileName = (name: string) => `${name.trim().replace(/[\s/\\:*?"<>|]+/g, '_')}.aow-map.json`;

export function useMaps() {
  const [state, setState] = useState(readStorage);
  const [saveFailed, setSaveFailed] = useState(false);
  // Always the last state, so that several changes in a row build on each other.
  const latest = useRef(state);

  /** Shows the change even if it cannot be saved, so that the user can still export it. Returns whether it was saved. */
  function save(store: MapsStore): boolean {
    latest.current = { store };
    setState(latest.current);
    try {
      localStorage.setItem(MAPS_KEY, JSON.stringify(store));
      setSaveFailed(false);
      return true;
    } catch {
      setSaveFailed(true);
      return false;
    }
  }

  function saveMaps(change: (maps: BattleMap[]) => BattleMap[]): boolean {
    const { store, blockedText } = latest.current;
    return blockedText === undefined && save({ ...store, maps: change(store.maps) });
  }

  return {
    maps: state.store.maps,
    saveFailed,
    unreadableCount: state.store.unreadable?.length ?? 0,
    isBlocked: state.blockedText !== undefined,

    addMap: (map: BattleMap) => saveMaps((maps) => [...maps, map]),
    saveMap: (changed: BattleMap) =>
      saveMaps((maps) => maps.map((map) => (map.id === changed.id ? { ...changed, savedAt: new Date().toISOString() } : map))),
    deleteMap: (id: string) => saveMaps((maps) => maps.filter((map) => map.id !== id)),

    exportMap: (map: BattleMap) => downloadJson(fileName(map.name), storeOf([map])),
    exportAll: () => downloadJson('ashes-of-war.aow-map.json', storeOf(latest.current.store.maps)),
    /** Adds the maps of a file. Rejects when it has none that can be read. */
    async importFile(file: File): Promise<{ imported: BattleMap[]; rejected: number }> {
      const contents = readMapsStore(JSON.parse(await file.text()));
      if (!contents || contents.maps.length === 0) throw new Error('No readable maps');
      const imported = contents.maps.map((map) => copyMap(map, map.name));
      saveMaps((maps) => [...maps, ...imported]);
      return { imported, rejected: contents.unreadable?.length ?? 0 };
    },

    downloadUnreadable() {
      const { store, blockedText } = latest.current;
      if (blockedText !== undefined) downloadText('ashes-of-war-unreadable-maps.json', blockedText);
      else downloadJson('ashes-of-war-unreadable-maps.json', store.unreadable);
    },
    discardUnreadable: () => save(storeOf(latest.current.store.maps)),
  };
}
