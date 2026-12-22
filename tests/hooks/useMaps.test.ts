import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createMap } from '../../src/domain/map/edit';
import { MAPS_KEY, useMaps } from '../../src/hooks/useMaps';
import { downloadJson, downloadText } from '../../src/utils/files';

vi.mock('../../src/utils/files', () => ({ downloadJson: vi.fn(), downloadText: vi.fn() }));

const map = createMap({ name: 'River: 1', width: 72, height: 48 });
const open = () => renderHook(() => useMaps()).result;
const stored = () => JSON.parse(localStorage.getItem(MAPS_KEY) ?? 'null');
const file = (value: unknown) => new File([JSON.stringify(value)], 'map.json');

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});
afterEach(() => vi.restoreAllMocks());

it('adds, saves and deletes maps', () => {
  const result = open();
  act(() => result.current.addMap(map));
  act(() => result.current.saveMap({ ...map, name: 'Other' }));
  expect(stored()).toMatchObject({ _version: 1, maps: [{ id: map.id, name: 'Other' }] });
  expect(open().current.maps[0]?.name).toBe('Other');
  act(() => result.current.deleteMap(map.id));
  expect(stored().maps).toEqual([]);
});

it('exports a map that can be imported again, without replacing it', async () => {
  const result = open();
  act(() => result.current.addMap(map));
  result.current.exportMap(map);
  const [name, contents] = vi.mocked(downloadJson).mock.calls[0]!;
  expect(name).toBe('River_1.aow-map.json');
  await act(() => result.current.importFile(file(contents)));
  expect(result.current.maps).toHaveLength(2);
  expect(result.current.maps[1]).toMatchObject({ name: map.name, zones: map.zones });
  expect(result.current.maps[1]!.id).not.toBe(map.id);
});

it('says how many maps of a file could not be read', async () => {
  const result = open();
  await act(async () => {
    expect(await result.current.importFile(file({ _version: 1, maps: [map, { id: 'x' }] }))).toMatchObject({ rejected: 1 });
  });
  await expect(result.current.importFile(file({ _version: 5, armies: [] }))).rejects.toThrow();
  expect(result.current.maps).toHaveLength(1);
});

it('reports a save that failed and keeps the change on the screen', () => {
  const result = open();
  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full');
  });
  act(() => result.current.addMap(map));
  expect(result.current).toMatchObject({ saveFailed: true, maps: [{ id: map.id }] });
  setItem.mockRestore();
  act(() => result.current.saveMap(map));
  expect(result.current.saveFailed).toBe(false);
});

it('keeps data of an unknown version until it is discarded', () => {
  const text = JSON.stringify({ _version: 9, maps: [] });
  localStorage.setItem(MAPS_KEY, text);
  const result = open();
  act(() => result.current.addMap(map));
  expect(result.current).toMatchObject({ isBlocked: true, maps: [] });
  expect(localStorage.getItem(MAPS_KEY)).toBe(text);
  result.current.downloadUnreadable();
  expect(downloadText).toHaveBeenCalledWith(expect.any(String), text);
  act(() => result.current.discardUnreadable());
  expect(result.current.isBlocked).toBe(false);
});

it('keeps a damaged map while the others change', () => {
  localStorage.setItem(MAPS_KEY, JSON.stringify({ _version: 1, maps: [map, { id: 'x' }] }));
  const result = open();
  expect(result.current).toMatchObject({ unreadableCount: 1, maps: [{ id: map.id }] });
  act(() => result.current.deleteMap(map.id));
  expect(stored()).toEqual({ _version: 1, maps: [], unreadable: [{ id: 'x' }] });
});
