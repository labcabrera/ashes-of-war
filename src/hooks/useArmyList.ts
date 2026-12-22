/**
 * useArmyList - the armies saved in the browser. The game logic is in src/domain/army; this hook
 * reads and writes them, and reports what could not be read or saved.
 */
import { useEffect, useRef, useState } from 'react';
import { catalogue, companiesById, ruleset } from '../data/catalogue';
import * as edit from '../domain/army/edit';
import { ARMIES_SCHEMA_VERSION, migrateArmiesStore, readArmyFile, type ArmiesStore } from '../domain/army/store';
import type { Army, ArmyMode } from '../domain/army/types';
import type { FactionId } from '../domain/types';
import i18n from '../i18n';
import { downloadJson, downloadText } from '../utils/files';

export const ARMIES_KEY = 'aow:armies';

const migrationContext = () => ({ ...catalogue, unassignedLabel: i18n.t('army.company.unassigned') });
const emptyStore: ArmiesStore = { _version: ARMIES_SCHEMA_VERSION, armies: [] };

interface State {
  store: ArmiesStore;
  /** Stored text that is not an army store of a known version. Nothing is saved over it. */
  blockedText?: string;
}

function readStorage(): State {
  const text = localStorage.getItem(ARMIES_KEY);
  if (text === null) return { store: emptyStore };
  try {
    const store = migrateArmiesStore(JSON.parse(text), migrationContext());
    if (store) return { store };
  } catch {
    // Not JSON: handled as any other unreadable data.
  }
  return { store: emptyStore, blockedText: text };
}

const fileName = (name: string) => `${name.trim().replace(/[\s/\\:*?"<>|]+/g, '_')}.aow.json`;

export function useArmyList() {
  const [state, setState] = useState(readStorage);
  const [saveFailed, setSaveFailed] = useState(false);
  // Always the last state, so that several changes in a row build on each other.
  const latest = useRef(state);

  function write(store: ArmiesStore): boolean {
    try {
      localStorage.setItem(ARMIES_KEY, JSON.stringify(store));
      return true;
    } catch {
      return false;
    }
  }

  /** Shows the change even if it cannot be saved, so that the user can still export it. */
  function save(store: ArmiesStore) {
    latest.current = { store };
    setState(latest.current);
    setSaveFailed(!write(store));
  }

  // Data from earlier versions is stored in the current one as soon as it has been read.
  useEffect(() => {
    const { store, blockedText } = latest.current;
    if (blockedText === undefined && localStorage.getItem(ARMIES_KEY) !== null) write(store);
  }, []);

  function saveArmies(change: (armies: Army[]) => Army[]) {
    const { store, blockedText } = latest.current;
    if (blockedText === undefined) save({ ...store, armies: change(store.armies) });
  }

  const add = (added: Army[]) => saveArmies((armies) => [...armies, ...added]);

  function change(armyId: string, apply: (army: Army) => Army) {
    saveArmies((armies) =>
      armies.map((army) => {
        const changed = army.id === armyId ? apply(army) : army;
        return changed === army
          ? army
          : { ...changed, rulesetVersion: ruleset.version, savedAt: new Date().toISOString() };
      }),
    );
  }

  return {
    armies: state.store.armies,
    saveFailed,
    unreadableCount: state.store.unreadable?.length ?? 0,
    isBlocked: state.blockedText !== undefined,

    createArmy(faction: FactionId, settings: edit.ArmySettings, mode: ArmyMode): Army {
      const army = { ...edit.createArmy(faction, settings, mode), rulesetVersion: ruleset.version };
      add([army]);
      return army;
    },
    /** The copy keeps the ruleset version, because its contents have not been reviewed. */
    duplicateArmy(army: Army, name: string): Army {
      const copy = { ...edit.copyArmy(army, name), savedAt: new Date().toISOString() };
      add([copy]);
      return copy;
    },
    deleteArmy: (id: string) => saveArmies((armies) => armies.filter((army) => army.id !== id)),

    changeSettings: (armyId: string, settings: edit.ArmySettings) =>
      change(armyId, (army) => edit.changeSettings(army, settings)),
    toCompanies: (armyId: string) => change(armyId, edit.toCompanies),
    addCompany: (armyId: string, companyTypeId?: string) =>
      change(armyId, (army) => edit.addCompany(army, companiesById.get(companyTypeId ?? ''))),
    addGroup: (armyId: string, parentId: string, slotId: string) =>
      change(armyId, (army) => edit.addGroup(army, parentId, slotId, catalogue)),
    fillSlot: (armyId: string, slot: Parameters<typeof edit.fillSlot>[1], unitId: string) =>
      change(armyId, (army) => edit.fillSlot(army, slot, unitId, catalogue)),
    addUnit: (armyId: string, companyId: string, unitId: string) =>
      change(armyId, (army) => edit.addUnit(army, companyId, unitId, catalogue)),
    updateNode: (armyId: string, nodeId: string, changes: edit.NodeChanges) =>
      change(armyId, (army) => edit.updateNode(army, nodeId, changes)),
    deleteNode: (armyId: string, nodeId: string) => change(armyId, (army) => edit.deleteNode(army, nodeId)),

    exportArmy: (army: Army) => downloadJson(fileName(army.name), { _version: ARMIES_SCHEMA_VERSION, ...army }),
    exportAll: () =>
      downloadJson('ashes-of-war.aow.json', { _version: ARMIES_SCHEMA_VERSION, armies: latest.current.store.armies }),
    /** Adds the armies of a file. Rejects when it has none that can be read. */
    async importFile(file: File): Promise<{ imported: Army[]; rejected: number }> {
      const contents = readArmyFile(JSON.parse(await file.text()), migrationContext());
      if (!contents || contents.armies.length === 0) throw new Error('No readable armies');
      const imported = contents.armies.map((army) => edit.copyArmy(army));
      add(imported);
      return { imported, rejected: contents.unreadable?.length ?? 0 };
    },

    downloadUnreadable() {
      const { store, blockedText } = latest.current;
      if (blockedText !== undefined) downloadText('ashes-of-war-unreadable.json', blockedText);
      else downloadJson('ashes-of-war-unreadable.json', store.unreadable);
    },
    discardUnreadable: () => save({ _version: ARMIES_SCHEMA_VERSION, armies: latest.current.store.armies }),
  };
}
