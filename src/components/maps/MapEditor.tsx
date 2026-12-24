/**
 * MapEditor - changes a map with the pointer, the keyboard or numbers. Every change is saved when it ends.
 */
import RedoIcon from '@mui/icons-material/Redo';
import UndoIcon from '@mui/icons-material/Undo';
import { Alert, Box, Button, Divider, IconButton, List, ListItemButton, MenuItem, Paper, Stack, TextField, Typography, useTheme } from '@mui/material';
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';
import * as edit from '../../domain/map/edit';
import { centreOf, overlap, toLocal } from '../../domain/map/geometry';
import { record, redo, undo, type History } from '../../domain/map/history';
import { isLine, LIMITS, TERRAIN_KINDS, type BattleMap, type Point, type TerrainKind } from '../../domain/map/types';
import { namesOf } from '../../utils/mapDrawing';
import EditorHandles from './EditorHandles';
import ElementPanel from './ElementPanel';
import MapDrawing from './MapDrawing';
import MapFrame, { CameraButtons, type MapCamera } from './MapFrame';
import { TerrainSample } from './MapLegend';
import NumberField from './NumberField';

/** An element, by its id, or one of the zones. */
export type Selection = { id: string } | { zone: 0 | 1 };

interface Drag {
  /** What is dragged, as in `data-part`, and its value. */
  part: string;
  value: string;
  from: Point;
  /** Where it started on the screen. */
  screen: Point;
  hasMoved: boolean;
}

/** A click that trembles a little does not move anything. */
const MIN_DRAG_PIXELS = 3;

interface Props {
  /** Where the editor starts: the map, and the changes that can be undone. */
  start: History<BattleMap>;
  onChange: (history: History<BattleMap>) => void;
}

const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
/** Steps of positions and sizes, in inches, and of angles. Without a step, anything goes. */
const STEPS = [1, 0.5, 0.25, 0] as const;
const TURNS = [15, 5, 1] as const;
/** How far the arrows move without a step. */
const FREE_NUDGE = 0.1;
/** From here, the map is drawn with detail. */
const NEAR = 2;
/** Inches around the table, so that the handles at its edges are whole. */
const MARGIN = 1.5;

export default function MapEditor({ start, onChange }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [history, setHistory] = useState(start);
  /** The map while something is dragged. */
  const [draft, setDraft] = useState<BattleMap>();
  const [selection, setSelection] = useState<Selection>();
  const [zoom, setZoom] = useState(1);
  const [step, setStep] = useState<number>(STEPS[0]);
  const [turn, setTurn] = useState<number>(TURNS[0]);
  const [announcement, setAnnouncement] = useState('');
  const drag = useRef<Drag>(undefined);
  /** A drag also ends with a click, which chooses nothing. */
  const hasDragged = useRef(false);
  const camera = useRef<MapCamera>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const saved = useRef(start.present);

  const { present } = history;
  const map = draft ?? present;
  const names = namesOf(map.elements, t);
  const selectedId = selection && 'id' in selection ? selection.id : undefined;
  const element = map.elements.find(({ id }) => id === selectedId);
  const zoneIndex = selection && 'zone' in selection ? selection.zone : undefined;

  // Undoing and redoing are saved as well.
  useEffect(() => {
    if (saved.current === present) return;
    saved.current = present;
    onChange(history);
  }, [present, history, onChange]);

  // The panel of an element goes away with it, and the keys have to keep working.
  const isShown = element !== undefined;
  useEffect(() => {
    if (selectedId !== undefined && document.activeElement === document.body) camera.current?.focus();
  }, [selectedId, isShown]);

  const commit = (next: BattleMap) => setHistory((current) => record(current, next));
  const sayPosition = (name: string, { x, y }: Point) => setAnnouncement(t('maps.editor.position', { name, x, y }));
  const sayElement = (next: BattleMap, id: string) => {
    const moved = next.elements.find((candidate) => candidate.id === id);
    if (moved) sayPosition(namesOf(next.elements, t).get(id)!, centreOf(moved));
  };

  function add(kind: TerrainKind) {
    // A little apart from the previous ones, so that they are not hidden.
    const apart = (present.elements.length % 5) * 2;
    const id = uuidv4();
    const next = edit.addElement(present, kind, { x: Math.round(present.width / 2) + apart, y: Math.round(present.height / 2) + apart }, id);
    if (next === present) return;
    commit(next);
    setSelection({ id });
    sayElement(next, id);
  }

  function duplicate(sourceId: string) {
    const id = uuidv4();
    const next = edit.duplicateElement(present, sourceId, id);
    if (next === present) return;
    commit(next);
    setSelection({ id });
    sayElement(next, id);
  }

  function remove(id: string) {
    setAnnouncement(t('maps.editor.deleted', { name: names.get(id) }));
    commit(edit.deleteElement(present, id));
    setSelection(undefined);
    // What had the focus may be gone.
    camera.current?.focus();
  }

  function moveSelection(arrow: Point) {
    const inches = step || FREE_NUDGE;
    const delta = { x: arrow.x * inches, y: arrow.y * inches };
    if (element) {
      const next = edit.moveElement(present, element.id, delta);
      commit(next);
      sayElement(next, element.id);
    } else if (zoneIndex !== undefined) {
      const { x, y } = present.zones[zoneIndex];
      const next = edit.setZone(present, zoneIndex, { x: x + delta.x, y: y + delta.y });
      commit(next);
      sayPosition(t(`maps.zones.${zoneIndex}`), next.zones[zoneIndex]);
    }
  }

  function handleKey(event: KeyboardEvent) {
    // Menus and dialogs also send their keys here, although they are elsewhere on the page.
    if ((event.target as Element).closest('input, textarea, [role="combobox"], [role="listbox"], [role="dialog"]')) return;
    const key = event.key.toLowerCase();
    const isCommand = event.ctrlKey || event.metaKey;
    const act = (action: () => void) => {
      event.preventDefault();
      action();
    };
    if (isCommand && key === 'z') act(() => setHistory(event.shiftKey ? redo : undo));
    else if (isCommand && key === 'y') act(() => setHistory(redo));
    else if (isCommand && key === 'd' && element) act(() => duplicate(element.id));
    else if (isCommand || event.altKey) return;
    else if (ARROWS[event.key] && selection) act(() => moveSelection(ARROWS[event.key]!));
    else if (event.key === 'Delete' && element) act(() => remove(element.id));
    else if (event.key === 'Escape' && (selection || draft)) act(cancel);
    else if (key === 'r' && element && !isLine(element)) {
      act(() => commit(edit.updateElement(present, element.id, { angle: element.angle + (event.shiftKey ? -turn : turn) })));
    } else if (camera.current?.followKey(event.key)) event.preventDefault();
  }

  function cancelDrag() {
    drag.current = undefined;
    setDraft(undefined);
  }

  function cancel() {
    if (drag.current) cancelDrag();
    else setSelection(undefined);
  }

  /** Position of the pointer on the table, in inches. */
  function pointOf(event: PointerEvent): Point {
    const matrix = svgRef.current?.getScreenCTM()?.inverse();
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix ?? undefined);
    return { x, y };
  }

  /** The map with what is dragged under the pointer. Shift leaves the steps aside. */
  function dragTo({ part, value, from }: Drag, to: Point, isFree: boolean): BattleMap {
    const snap = (inches: number) => (isFree || step === 0 ? inches : Math.round(inches / step) * step);
    const snapped = ({ x, y }: Point): Point => ({ x: snap(x), y: snap(y) });
    if (part === 'zone' || part === 'corner') {
      const index = value.startsWith('0') ? 0 : 1;
      const { x, y, width, height } = present.zones[index];
      if (part === 'zone') return edit.setZone(present, index, snapped({ x: x + to.x - from.x, y: y + to.y - from.y }));
      if (value.endsWith('end')) return edit.setZone(present, index, { width: snap(to.x - x), height: snap(to.y - y) });
      // From the first corner, the opposite one stays.
      const start = snapped({
        x: Math.min(Math.max(0, to.x), x + width - LIMITS.zone),
        y: Math.min(Math.max(0, to.y), y + height - LIMITS.zone),
      });
      return edit.setZone(present, index, { ...start, width: x + width - start.x, height: y + height - start.y });
    }

    const dragged = present.elements.find(({ id }) => id === (part === 'element' ? value : selectedId));
    if (!dragged) return present;
    const { id } = dragged;
    if (part === 'element') {
      const delta = { x: to.x - from.x, y: to.y - from.y };
      // The points of a line are in whole inches, but not always its centre.
      if (isLine(dragged)) return edit.moveElement(present, id, snapped(delta));
      return edit.updateElement(present, id, snapped({ x: dragged.x + delta.x, y: dragged.y + delta.y }));
    }
    const index = Number(value);
    if (part === 'point') return edit.movePoint(present, id, index, snapped(to));
    if (part === 'middle') return edit.movePoint(edit.addPoint(present, id, index), id, index + 1, snapped(to));
    if (isLine(dragged)) return present;
    if (part === 'resize') {
      // The centre stays, so the element grows on both sides.
      const local = toLocal(dragged, to);
      return edit.updateElement(present, id, { width: snap(2 * Math.abs(local.x)), height: snap(2 * Math.abs(local.y)) });
    }
    const angle = (Math.atan2(to.y - dragged.y, to.x - dragged.x) * 180) / Math.PI + (value === 'down' ? -90 : 90);
    return edit.updateElement(present, id, { angle: isFree ? angle : Math.round(angle / turn) * turn });
  }

  function handleDown(event: PointerEvent<SVGSVGElement>) {
    hasDragged.current = false;
    if (event.button !== 0 || !event.isPrimary) return;
    // Applies the number that was being written, whose field may disappear.
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
    const [part, ...rest] = (event.target as Element).closest('[data-part]')?.getAttribute('data-part')?.split(':') ?? [];
    const value = rest.join(':');
    if (!part) return;
    const wasSelected = part === 'element' ? value === selectedId : part !== 'zone' || Number(value) === zoneIndex;
    if (part === 'element') setSelection({ id: value });
    // The zones are large and a finger also moves the map: both have to be chosen before moving them.
    if (!wasSelected && (part === 'zone' || event.pointerType !== 'mouse')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    hasDragged.current = true;
    drag.current = { part, value, from: pointOf(event), screen: { x: event.clientX, y: event.clientY }, hasMoved: false };
  }

  function handleMove(event: PointerEvent) {
    const { current } = drag;
    if (!current) return;
    const { x, y } = current.screen;
    if (!current.hasMoved && Math.hypot(event.clientX - x, event.clientY - y) < MIN_DRAG_PIXELS) return;
    current.hasMoved = true;
    setDraft(dragTo(current, pointOf(event), event.shiftKey));
  }

  function handleUp(event: PointerEvent) {
    const { current } = drag;
    if (!current) return;
    // Pressing the middle of a stretch adds a point there.
    if (current.hasMoved || current.part === 'middle') commit(dragTo(current, pointOf(event), event.shiftKey));
    drag.current = undefined;
    setDraft(undefined);
  }

  /** Without dragging anything: zones are chosen, and an empty place chooses nothing. */
  function handleClick(event: MouseEvent) {
    if (hasDragged.current) return;
    const part = (event.target as Element).closest('[data-part]')?.getAttribute('data-part');
    if (!part) setSelection(undefined);
    else if (part.startsWith('zone:')) setSelection({ zone: part === 'zone:0' ? 0 : 1 });
  }

  const choice = (label: string, value: number, options: readonly number[], nameOf: (value: number) => string, apply: (value: number) => void) => (
    <TextField select size="small" label={label} value={value} onChange={(event) => apply(Number(event.target.value))} sx={{ width: 110 }}>
      {options.map((option) => <MenuItem key={option} value={option}>{nameOf(option)}</MenuItem>)}
    </TextField>
  );

  const isFull = present.elements.length >= LIMITS.elements;
  return (
    <Box onKeyDown={handleKey} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: 2, alignItems: 'start' }}>
      <Paper sx={{ p: 1 }}>
        <Box role="group" aria-label={t('maps.editor.add')} sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1 }}>
          {TERRAIN_KINDS.map((kind) => (
            <Button key={kind} size="small" color="inherit" disabled={isFull} startIcon={<TerrainSample kind={kind} />} onClick={() => add(kind)}>
              {t(`maps.kinds.${kind}`)}
            </Button>
          ))}
        </Box>
        <Divider />
        <Box role="group" aria-label={t('maps.editor.tools')} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, my: 0.5 }}>
          <IconButton aria-label={t('maps.editor.undo')} title={t('maps.editor.undo')} disabled={history.past.length === 0} onClick={() => setHistory(undo)}>
            <UndoIcon />
          </IconButton>
          <IconButton aria-label={t('maps.editor.redo')} title={t('maps.editor.redo')} disabled={history.future.length === 0} onClick={() => setHistory(redo)}>
            <RedoIcon />
          </IconButton>
          <CameraButtons zoom={zoom} camera={camera} />
          <Box sx={{ display: 'flex', gap: 1, ml: 1, my: 0.75 }}>
            {choice(t('maps.editor.step'), step, STEPS, (value) => (value === 0 ? t('maps.editor.freeStep') : `${value}"`), setStep)}
            {choice(t('maps.editor.turnStep'), turn, TURNS, (value) => `${value}°`, setTurn)}
          </Box>
        </Box>
        <MapFrame
          ref={camera}
          width={map.width}
          height={map.height}
          margin={MARGIN}
          label={t('maps.editor.canvas')}
          canMove={() => drag.current === undefined}
          onZoom={setZoom}
          sx={{ aspectRatio: `${map.width + 2 * MARGIN} / ${map.height + 2 * MARGIN}`, width: '100%', maxHeight: '78vh', '& [data-chosen]': { cursor: 'grab' } }}
        >
          <MapDrawing
            ref={svgRef}
            map={map}
            label={map.name}
            fineGrid
            isNear={zoom >= NEAR}
            margin={MARGIN}
            chosenPart={element ? `element:${element.id}` : `zone:${zoneIndex}`}
            onPointerDown={handleDown}
            onPointerMove={handleMove}
            onPointerUp={handleUp}
            onPointerCancel={cancelDrag}
            onClick={handleClick}
            style={{ userSelect: 'none' }}
          >
            <EditorHandles map={map} element={element} zoneIndex={zoneIndex} size={Math.max(map.width / 85, map.height / 75) / zoom} colour={theme.colours.blue} />
          </MapDrawing>
        </MapFrame>
        {/* Below the table, which must not move while something is dragged. */}
        {isFull && <Alert severity="info" sx={{ mt: 1 }}>{t('maps.editor.full')}</Alert>}
        {overlap(...map.zones) && <Alert severity="warning" sx={{ mt: 1 }}>{t('maps.zoneOverlap')}</Alert>}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1, px: 1 }}>{t('maps.editor.keys')}</Typography>
        <Box
          aria-live="polite"
          sx={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}
        >
          {announcement}
        </Box>
      </Paper>

      <Stack spacing={2}>
        <Paper component="section" aria-label={t('maps.editor.elements')} sx={{ p: 0 }}>
          <Typography variant="h5" component="h2" sx={{ px: 2, pt: 2, pb: 1 }}>{t('maps.editor.elements')}</Typography>
          <List dense component="div" sx={{ maxHeight: 260, overflowY: 'auto', py: 0 }}>
            {([0, 1] as const).map((zone) => (
              <ListItemButton key={zone} component="button" aria-pressed={zone === zoneIndex} selected={zone === zoneIndex} onClick={() => setSelection({ zone })} sx={{ width: '100%', font: 'inherit' }}>
                {t(`maps.zones.${zone}`)}
              </ListItemButton>
            ))}
            {map.elements.map(({ id }) => (
              <ListItemButton key={id} component="button" aria-pressed={id === selectedId} selected={id === selectedId} onClick={() => setSelection({ id })} sx={{ width: '100%', font: 'inherit' }}>
                {names.get(id)}
              </ListItemButton>
            ))}
          </List>
          {map.elements.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1.5 }}>{t('maps.editor.noElements')}</Typography>}
        </Paper>

        <Paper component="section" aria-label={t('maps.editor.chosen')} sx={{ p: 2 }}>
          {element && (
            <ElementPanel
              key={element.id}
              map={present}
              element={element}
              name={names.get(element.id)!}
              onChange={commit}
              onDuplicate={() => duplicate(element.id)}
              onDelete={() => remove(element.id)}
            />
          )}
          {zoneIndex !== undefined && (
            <>
              <Typography variant="h5" component="h2" sx={{ mb: 2 }}>{t(`maps.zones.${zoneIndex}`)}</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                {([['x', 'x'], ['y', 'y'], ['width', 'elementWidth'], ['height', 'elementHeight']] as const).map(([field, label]) => (
                  <NumberField
                    key={field}
                    label={t(`maps.editor.${label}`)}
                    value={map.zones[zoneIndex][field]}
                    onChange={(value) => commit(edit.setZone(present, zoneIndex, { [field]: value }))}
                  />
                ))}
              </Box>
            </>
          )}
          {!element && zoneIndex === undefined && <Typography color="text.secondary">{t('maps.editor.none')}</Typography>}
        </Paper>

        <Paper component="section" aria-label={t('maps.editor.settings')} sx={{ p: 2 }}>
          <Typography variant="h5" component="h2" sx={{ mb: 2 }}>{t('maps.editor.settings')}</Typography>
          <Stack spacing={1.5}>
            <TextField
              key={present.name}
              label={t('maps.name')}
              size="small"
              defaultValue={present.name}
              onBlur={(event) => commit(edit.changeSettings(present, { name: event.target.value }))}
              onKeyDown={(event) => event.key === 'Enter' && (event.target as HTMLInputElement).blur()}
              slotProps={{ htmlInput: { maxLength: LIMITS.name } }}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <NumberField label={t('maps.editor.elementWidth')} value={map.width} {...LIMITS.side} onChange={(width) => commit(edit.changeSettings(present, { width }))} />
              <NumberField label={t('maps.editor.elementHeight')} value={map.height} {...LIMITS.side} onChange={(height) => commit(edit.changeSettings(present, { height }))} />
            </Box>
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
}
