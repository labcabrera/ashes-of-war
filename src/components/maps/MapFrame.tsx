/**
 * MapFrame - a map that fills its place, zoomed with the wheel and moved by dragging it. What is seen is written straight on the
 * drawing, so that nothing else is calculated again while it moves.
 */
import FitScreenIcon from '@mui/icons-material/FitScreen';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import { Box, IconButton, type SxProps, type Theme } from '@mui/material';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { Point } from '../../domain/map/types';
import { inchesPerPixel, MAX_ZOOM, settle, viewOf, wholeOf, zoomAt, type Area, type Camera } from '../../utils/mapCamera';

/** A click that trembles a little does not move anything. */
const MIN_DRAG_PIXELS = 3;
const BUTTON_ZOOM = 1.5;
const KEY_PIXELS = 80;
const ARROWS: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

export interface MapCamera {
  zoomBy: (factor: number) => void;
  showWhole: () => void;
  /** Brings a place of the map to the middle, when it is not seen. */
  reveal: (at: Point) => void;
  /** Follows a key, and says whether it was one of its own. The arrows are only for the map while it has the focus. */
  followKey: (key: string) => boolean;
  focus: () => void;
}

interface Props {
  /** Size of the map, and the space around it, in inches. */
  width: number;
  height: number;
  margin: number;
  label: string;
  /** Whether what has just been pressed lets the map move. */
  canMove?: () => boolean;
  /** Told by steps, for what depends on the zoom. */
  onZoom: (zoom: number) => void;
  sx?: SxProps<Theme>;
  /** Only a MapDrawing. */
  children: ReactNode;
}

/** The exact limits, and a quarter of each doubling between them. */
const stepOf = (zoom: number) => (zoom <= 1 || zoom >= MAX_ZOOM ? zoom : Math.min(MAX_ZOOM - 0.5, 2 ** (Math.ceil(Math.log2(zoom) * 4) / 4)));

const MapFrame = forwardRef<MapCamera, Props>(function MapFrame({ width, height, margin, label, canMove, onZoom, sx, children }, ref) {
  const frame = useRef<HTMLDivElement>(null);
  const area = useMemo<Area>(() => ({ x: -margin, y: -margin, width: width + 2 * margin, height: height + 2 * margin }), [width, height, margin]);
  const camera = useRef<Camera>(undefined);
  const step = useRef(1);
  const grip = useRef<{ pointer: number; x: number; y: number; isMoving: boolean }>(undefined);
  /** Fingers on the map. Two of them zoom. */
  const fingers = useRef(new Map<number, Point>());
  const ignoresClick = useRef(false);

  const sizeOf = useCallback(() => {
    const { clientWidth, clientHeight } = frame.current!;
    return clientWidth > 0 && clientHeight > 0 ? { width: clientWidth, height: clientHeight } : { width: area.width, height: area.height };
  }, [area]);

  const show = useCallback((next: (current: Camera, size: ReturnType<typeof sizeOf>) => Camera) => {
    const svg = frame.current?.querySelector<SVGSVGElement>(':scope > svg');
    if (!svg) return;
    const size = sizeOf();
    const settled = settle(next(camera.current ?? wholeOf(area), size), area, size);
    camera.current = settled;
    const view = viewOf(settled, area, size);
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.width} ${view.height}`);
    svg.style.setProperty('--map-zoom', String(settled.zoom));
    if (stepOf(settled.zoom) === step.current) return;
    step.current = stepOf(settled.zoom);
    onZoom(step.current);
  }, [area, onZoom, sizeOf]);

  /** Zooms around a place of the screen. */
  const zoomTo = useCallback((factor: number, screen?: Point) => show((current, size) => {
    if (!screen) return zoomAt(current, factor, current, area, size);
    const box = frame.current!.getBoundingClientRect();
    const view = viewOf(current, area, size);
    const inches = inchesPerPixel(current, area, size);
    return zoomAt(current, factor, { x: view.x + (screen.x - box.left) * inches, y: view.y + (screen.y - box.top) * inches }, area, size);
  }), [area, show]);

  const moveBy = useCallback((x: number, y: number) => show((current, size) => {
    const inches = inchesPerPixel(current, area, size);
    return { ...current, x: current.x + x * inches, y: current.y + y * inches };
  }), [area, show]);

  useLayoutEffect(() => {
    show((current) => current);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => show((current) => current));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, [show]);

  // The listeners of React cannot stop the scroll of the page.
  useEffect(() => {
    const element = frame.current!;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      // Some browsers count lines. With Ctrl, it is the gesture of a touch pad, which is slower.
      const pixels = event.deltaY * (event.deltaMode === 1 ? 33 : 1);
      zoomTo(Math.exp(-Math.max(-240, Math.min(240, pixels)) * (event.ctrlKey ? 0.01 : 0.0018)), { x: event.clientX, y: event.clientY });
    };
    element.addEventListener('wheel', handleWheel, { passive: false });
    return () => element.removeEventListener('wheel', handleWheel);
  }, [zoomTo]);

  useImperativeHandle(ref, () => ({
    zoomBy: (factor) => zoomTo(factor),
    showWhole: () => show(() => wholeOf(area)),
    reveal: ({ x, y }) => show((current, size) => {
      const view = viewOf(current, area, size);
      const isSeen = x > view.x + 3 && y > view.y + 3 && x < view.x + view.width - 3 && y < view.y + view.height - 3;
      return isSeen || current.zoom === 1 ? current : { ...current, x, y };
    }),
    followKey: (key) => {
      const arrow = ARROWS[key];
      if (arrow && frame.current?.contains(document.activeElement)) moveBy(arrow.x * KEY_PIXELS, arrow.y * KEY_PIXELS);
      else if (key === '+') zoomTo(BUTTON_ZOOM);
      else if (key === '-') zoomTo(1 / BUTTON_ZOOM);
      else if (key === '0') show(() => wholeOf(area));
      else return false;
      return true;
    },
    focus: () => frame.current?.focus({ preventScroll: true }),
  }), [area, moveBy, show, zoomTo]);

  function handleDown(event: PointerEvent) {
    ignoresClick.current = false;
    const at = { x: event.clientX, y: event.clientY };
    if (event.pointerType === 'touch') fingers.current.set(event.pointerId, at);
    // The drawing has been told before, and may have taken what is under the pointer.
    const isFree = event.button === 1 || (event.button === 0 && (canMove?.() ?? true));
    grip.current = isFree && fingers.current.size < 2 ? { pointer: event.pointerId, ...at, isMoving: false } : undefined;
  }

  function handleMove(event: PointerEvent) {
    const at = { x: event.clientX, y: event.clientY };
    const before = fingers.current.get(event.pointerId);
    if (before && fingers.current.size === 2 && (canMove?.() ?? true)) {
      const other = [...fingers.current].find(([id]) => id !== event.pointerId)![1];
      const middle = (point: Point) => ({ x: (point.x + other.x) / 2, y: (point.y + other.y) / 2 });
      const [from, to] = [middle(before), middle(at)];
      fingers.current.set(event.pointerId, at);
      moveBy(from.x - to.x, from.y - to.y);
      zoomTo(Math.hypot(at.x - other.x, at.y - other.y) / Math.max(1, Math.hypot(before.x - other.x, before.y - other.y)), to);
      return;
    }
    if (before) fingers.current.set(event.pointerId, at);
    const { current } = grip;
    if (!current || current.pointer !== event.pointerId) return;
    if (!current.isMoving) {
      if (Math.hypot(at.x - current.x, at.y - current.y) < MIN_DRAG_PIXELS) return;
      current.isMoving = true;
      ignoresClick.current = true;
      frame.current!.setPointerCapture(event.pointerId);
      frame.current!.dataset.moving = 'true';
    }
    moveBy(current.x - at.x, current.y - at.y);
    Object.assign(current, at);
  }

  function handleEnd(event: PointerEvent) {
    fingers.current.delete(event.pointerId);
    grip.current = undefined;
    delete frame.current!.dataset.moving;
  }

  /** Moving the map also ends with a click, which is not one for what is drawn. */
  function handleClick(event: MouseEvent) {
    if (!ignoresClick.current) return;
    ignoresClick.current = false;
    event.stopPropagation();
  }

  return (
    <Box
      ref={frame}
      role="region"
      aria-label={label}
      tabIndex={0}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleEnd}
      onPointerCancel={handleEnd}
      onClickCapture={handleClick}
      // The middle button would start the scroll of some browsers.
      onMouseDown={(event) => event.button === 1 && event.preventDefault()}
      sx={[
        {
          overflow: 'hidden', touchAction: 'none', cursor: 'grab',
          '&[data-moving], &[data-moving] *': { cursor: 'grabbing !important' },
          '& > svg': { display: 'block', width: '100%', height: '100%' },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  );
});

export default MapFrame;

export function CameraButtons({ zoom, camera }: { zoom: number; camera: RefObject<MapCamera | null> }) {
  const { t } = useTranslation();
  const button = (label: string, isDisabled: boolean, icon: ReactNode, act: () => void) => (
    <IconButton aria-label={t(label)} title={t(label)} disabled={isDisabled} onClick={act}>{icon}</IconButton>
  );
  return (
    <>
      {button('maps.editor.zoomOut', zoom <= 1, <ZoomOutIcon />, () => camera.current?.zoomBy(1 / BUTTON_ZOOM))}
      {button('maps.editor.zoomIn', zoom >= MAX_ZOOM, <ZoomInIcon />, () => camera.current?.zoomBy(BUTTON_ZOOM))}
      {button('maps.editor.whole', false, <FitScreenIcon />, () => camera.current?.showWhole())}
    </>
  );
}
