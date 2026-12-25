/**
 * BattleTable - the map of a battle with its units, and what is drawn over it: zone, path, targets and handles. It decides nothing.
 */
import { Box, useTheme } from '@mui/material';
import { useCallback, useState, type ComponentProps, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import type { WeaponAim } from '../../domain/battle/aims';
import { isPlaced, type Placed, type walk } from '../../domain/battle/field';
import { controlOf } from '../../domain/battle/objectives';
import type { Reach as ReachArea } from '../../domain/battle/reach';
import { enemiesSeen } from '../../domain/battle/sight';
import type { Battle, BattleUnit } from '../../domain/battle/types';
import type { Point } from '../../domain/map/types';
import { useDisplaySettings } from '../../hooks/useDisplaySettings';
import { outline } from '../../utils/mapDrawing';
import MapDrawing from '../maps/MapDrawing';
import MapFrame, { type MapCamera } from '../maps/MapFrame';
import ZoomFrame, { ZoomButtons } from '../maps/ZoomFrame';
import BattleUnits from './BattleUnits';
import CommandAuras from './CommandAuras';
import FiringArcs from './FiringArcs';
import ObjectiveMarks from './ObjectiveMarks';
import Reach from './Reach';
import SightZone from './SightZone';
import TurnHandle, { handleOf } from './TurnHandle';
import UndoMove from './UndoMove';

const MARGIN = 1.5;
/** From here, the terrain is drawn with detail. */
const NEAR = 2;
/** Before they are chosen, zones have numbers instead of the letter of a side. */
const NUMBERS: [string, string] = ['1', '2'];

type Handlers = Pick<ComponentProps<typeof MapDrawing>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onClick'>;

interface Props extends Pick<ComponentProps<typeof BattleUnits>, 'targetIds' | 'inRange' | 'pending'> {
  battle: Battle;
  /** The battle with the unit that is being dragged or turned in its new place. */
  shown: Battle;
  selected?: BattleUnit;
  svgRef: RefObject<SVGSVGElement>;
  handlers: Handlers;
  /** Without it, the table is only looked at, on a small screen. */
  isPlayable: boolean;
  camera: RefObject<MapCamera>;
  canMove: () => boolean;
  onZoom: (zoom: number) => void;
  /** Pixels left at one side, when the table cannot be under the tools. */
  roomForTools: number;
  reach?: ReachArea;
  /** Where the unit that is being moved would be, to show what it would see. Without it, the chosen one looks from its place. */
  sight?: Point;
  /** Where the unit that is being moved comes from. */
  origin?: Point;
  path?: { trace: ReturnType<typeof walk>; isValid: boolean };
  watch?: Point;
  /** What the computer has just done: the unit, and what it has shot at. */
  mark?: { unit: Point; target?: Point };
  isMoving?: boolean;
  shooter?: Placed;
  weapons: WeaponAim[];
  weapon?: number;
  turner?: Placed;
  turning?: { angle: number; by: 'front' | 'behind' };
  isDragging: boolean;
  /** The last movement, while it can be undone. */
  undo?: { unit: string; at: Point; onUndo: () => void };
  /** A place where the dragged unit cannot be left. */
  wrong?: Point;
}

const cross = ({ x, y }: Point, size: number) => `M${x - size} ${y - size}l${2 * size} ${2 * size}m0 ${-2 * size}l${-2 * size} ${2 * size}`;

export default function BattleTable({
  battle, shown, selected, svgRef, handlers, isPlayable, camera, canMove, onZoom, roomForTools, reach, sight, origin, path, watch, mark, isMoving, shooter, weapons, weapon, turner, turning, isDragging, undo, wrong,
  targetIds, inRange, pending,
}: Props) {
  const { t } = useTranslation();
  const { colours, palette } = useTheme();
  const { battleView, hasUnitNames, hasCommandAuras, hasObjectiveMarks, hasObjectiveRanges, hasSightZone, hasFiringArcs } = useDisplaySettings();
  const [zoom, setZoom] = useState(1);
  const { map, phase } = battle;
  const isChoosing = phase === 'initiative' || phase === 'zone';
  const handleZoom = useCallback((next: number) => {
    setZoom(next);
    onZoom(next);
  }, [onZoom]);

  const chosen = shown.units.find(({ id }) => id === selected?.id);
  const eyes = hasSightZone && chosen && isPlaced(chosen) ? (sight ?? chosen.at) : undefined;
  const seen = eyes && chosen && enemiesSeen(shown, battleRules, chosen, eyes);

  const drawing = (
    <MapDrawing
      ref={svgRef}
      map={map}
      label={map.name}
      zoneNames={isChoosing ? NUMBERS : undefined}
      hasZones={isChoosing || phase === 'deployment'}
      isNear={zoom >= NEAR}
      margin={MARGIN}
      {...handlers}
      style={{ userSelect: 'none' }}
    >
      {eyes && <SightZone battle={battle} from={eyes} />}
      {hasObjectiveMarks && shown.objectives && (
        <ObjectiveMarks objectives={shown.objectives} table={map} control={shown.objectives.map((objective) => controlOf(shown, battleRules, objective))} hasRange={hasObjectiveRanges} />
      )}
      {hasCommandAuras && <CommandAuras battle={shown} />}
      {reach && <Reach reach={reach} />}
      {hasFiringArcs && chosen && isPlaced(chosen) && <FiringArcs unit={{ ...chosen, angle: turning && turner?.id === chosen.id ? turning.angle : chosen.angle }} table={map} />}
      {origin && <circle cx={origin.x} cy={origin.y} r={1.3} fill="none" stroke={colours.muted} strokeWidth={0.2} strokeDasharray="0.5 0.35" pointerEvents="none" />}
      {path && (
        <g pointerEvents="none">
          <polyline points={path.trace.steps.map(({ x, y }) => `${x},${y}`).join(' ')} fill="none" stroke={colours.sand} style={outline(0.3)} />
          <circle cx={path.trace.end.x} cy={path.trace.end.y} r={1.3} fill="none" stroke={path.isValid ? colours.sand : palette.primary.main} strokeWidth={0.3} />
          {!path.isValid && <path d={cross(path.trace.end, 0.9)} stroke={palette.primary.main} strokeWidth={0.3} />}
        </g>
      )}
      {watch && selected?.at && (
        <g pointerEvents="none">
          <line x1={selected.at.x} y1={selected.at.y} x2={watch.x} y2={watch.y} stroke={palette.primary.main} strokeWidth={0.2} strokeDasharray="0.8 0.5" />
          <circle cx={watch.x} cy={watch.y} r={0.7} fill="none" stroke={palette.primary.main} strokeWidth={0.3} />
        </g>
      )}
      {shooter && weapons.map(({ index, target }) => target && (
        <line
          key={index}
          x1={shooter.at.x}
          y1={shooter.at.y}
          x2={target.at.x}
          y2={target.at.y}
          stroke={palette.primary.main}
          style={outline(index === weapon ? 0.35 : 0.2)}
          strokeDasharray="0.8 0.5"
          pointerEvents="none"
        />
      ))}
      <BattleUnits battle={shown} view={battleView} hasNames={hasUnitNames} selectedId={selected?.id} targetIds={targetIds} inRange={inRange} seen={seen} pending={pending} isMoving={isMoving} />
      {mark && (
        <g data-part="mark" pointerEvents="none" fill="none">
          <circle cx={mark.unit.x} cy={mark.unit.y} r={2.4} stroke={colours.sand} strokeWidth={0.35} />
          {mark.target && <line x1={mark.unit.x} y1={mark.unit.y} x2={mark.target.x} y2={mark.target.y} stroke={palette.primary.main} style={outline(0.3)} strokeDasharray="0.8 0.5" />}
          {mark.target && <circle cx={mark.target.x} cy={mark.target.y} r={2.1} stroke={palette.primary.main} strokeWidth={0.25} />}
        </g>
      )}
      {turner && !isDragging && <TurnHandle at={turner.at} angle={turning?.angle ?? turner.angle} table={map} isBehind={turning && turning.by === 'behind'} />}
      {undo && (
        <UndoMove
          at={undo.at}
          handle={turner?.id === undo.unit ? handleOf({ at: turner.at, angle: turner.angle, table: map }) : undefined}
          table={map}
          onUndo={undo.onUndo}
        />
      )}
      {wrong && <path d={cross(wrong, 1.6)} stroke={palette.primary.main} strokeWidth={0.4} pointerEvents="none" />}
    </MapDrawing>
  );

  if (!isPlayable) {
    return (
      <>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}><ZoomButtons zoom={zoom} onChange={setZoom} /></Box>
        <ZoomFrame zoom={zoom} ratio={(map.width + 2 * MARGIN) / (map.height + 2 * MARGIN)} label={t('battle.table')}>{drawing}</ZoomFrame>
      </>
    );
  }
  return (
    <MapFrame
      ref={camera}
      width={map.width}
      height={map.height}
      margin={MARGIN}
      label={t('battle.table')}
      canMove={canMove}
      onZoom={handleZoom}
      sx={{ position: 'absolute', inset: 0, left: roomForTools }}
    >
      {drawing}
    </MapFrame>
  );
}
