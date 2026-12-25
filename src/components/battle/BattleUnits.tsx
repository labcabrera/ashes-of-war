/**
 * BattleUnits - the units of a battle over its map. Each side has its outline, and each state its mark, so that they
 * can be told apart without colours.
 */
import { useMediaQuery, useTheme } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules, battleValues } from '../../data/battle';
import { countersOf, fullHitPoints } from '../../domain/battle/fire';
import { isInfantry, isPlaced, isVehicle, profileOf, sizeOf, type Placed } from '../../domain/battle/field';
import type { enemiesSeen } from '../../domain/battle/sight';
import type { Battle, BattleUnit, Phase } from '../../domain/battle/types';
import type { BattleView } from '../../hooks/useDisplaySettings';
import { shortUnitName, stateTexts, unitName } from '../../utils/battleText';
import { unitImageUrl } from '../../utils/images';
import { outline } from '../../utils/mapDrawing';
import { noseOf } from '../../utils/unitNose';
import { natoSymbols } from '../symbols/NatoSymbol';
import PendingIcon from './PendingIcon';

/** Size of the boxes with photographs, in inches. They are larger than the room that a unit takes, to be recognised. */
const PHOTO = { width: 3.2, height: 2.2 };
/** The point that shows the facing. That of a symbol takes the whole front of a vehicle. */
const NOSE = { symbol: { half: 0.625, length: 1.15 }, photo: { half: 0.75, length: 1.2 } };
/** Between the two outlines of side B. */
const DOUBLE = 0.2;
/** Radius of the mark of a unit that can still do something. */
const PENDING = 0.72;
/** Names over the units, in inches. They let the terrain be seen. */
const NAME = { size: 0.68, opacity: 0.75 };
/** Room of the mark of a unit on watch, over it. */
const WATCH = 0.9;
/** The bar of hit points under vehicles and guns. */
const BAR = { width: 2.4, height: 0.3 };
/** The counters under a unit, in inches. */
const COUNTER = { size: 0.44, step: 0.52, gap: 0.1 };
/** Opacity of the units that have nothing to do with the chosen one. */
const DIMMED = 0.4;

interface Props {
  battle: Battle;
  /** Units are shown with their symbol or with their photograph. */
  view?: BattleView;
  /** Writes the name of each unit over it. */
  hasNames?: boolean;
  selectedId?: string;
  /** Units that are shot at. */
  targetIds?: ReadonlySet<string>;
  /** Units that the chosen weapon can shoot at. */
  inRange?: ReadonlySet<string>;
  /** Enemies that the chosen unit sees, and whether they have cover. */
  seen?: ReturnType<typeof enemiesSeen>;
  /** Units that can still do something in this phase. */
  pending?: ReadonlySet<string>;
  /** Units go to their new place instead of appearing there. */
  isMoving?: boolean;
}

function Wreck({ unit }: { unit: BattleUnit }) {
  const { colours } = useTheme();
  const { width, height } = sizeOf(unit, battleRules);
  return (
    <g transform={`translate(${unit.at!.x} ${unit.at!.y}) rotate(${unit.angle})`}>
      <rect x={-width / 2} y={-height / 2} width={width} height={height} fill={colours.ground} stroke={colours.muted} strokeWidth={0.18} strokeDasharray="0.4 0.25" />
      <path d={`M${-width / 2} ${-height / 2}L${width / 2} ${height / 2}M${width / 2} ${-height / 2}L${-width / 2} ${height / 2}`} stroke={colours.muted} strokeWidth={0.18} />
    </g>
  );
}

function Badge({ x, y, text, fill, ink }: { x: number; y: number; text: string; fill: string; ink: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={0.52} fill={fill} stroke={ink} strokeWidth={0.1} />
      <text y={0.3} textAnchor="middle" fontSize={0.85} fontWeight={700} fill={ink}>{text}</text>
    </g>
  );
}

/** A row of counters under a unit, with those that are lost first. */
function Counters({ kind, lost, total = lost, y }: { kind: 'casualties' | 'organisation'; lost: number; total?: number; y: number }) {
  const { colours } = useTheme();
  const { size, step } = COUNTER;
  return Array.from({ length: total }, (_, index) => {
    const x = (index - (total - 1) / 2) * step;
    const isLost = index < lost;
    const look = { 'data-counter': kind, 'data-lost': isLost || undefined };
    return kind === 'organisation'
      ? <circle key={index} {...look} cx={x} cy={y + size / 2} r={size / 2} fill={colours.blue} stroke={colours.ground} strokeWidth={0.08} />
      : <rect key={index} {...look} x={x - size / 2} y={y} width={size} height={size} fill={isLost ? colours.red : colours.ground} stroke={isLost ? colours.ground : colours.sand} strokeWidth={isLost ? 0.08 : 0.05} />;
  });
}

/** What a unit has lost, under it. Untouched infantry has nothing. */
function Losses({ unit, low }: { unit: Placed; low: number }) {
  const { colours } = useTheme();
  const total = fullHitPoints(unit, battleRules);
  const { organisation } = countersOf(unit, battleRules);
  const isSquad = isInfantry(unit, battleRules);
  const lost = total - unit.hitPoints;
  const first = !isSquad ? BAR.height : lost > 0 ? COUNTER.size : 0;
  return (
    <>
      {isSquad && lost > 0 && <Counters kind="casualties" lost={lost} total={total} y={low} />}
      {!isSquad && (
        <>
          <rect data-bar="hitPoints" x={-BAR.width / 2} y={low} width={BAR.width} height={BAR.height} fill={colours.ground} stroke={colours.sand} strokeWidth={0.06} />
          <rect x={-BAR.width / 2} y={low} width={(BAR.width * unit.hitPoints) / total} height={BAR.height} fill={colours.sand} />
        </>
      )}
      <Counters kind="organisation" lost={organisation} y={low + (first > 0 ? first + COUNTER.gap : 0)} />
    </>
  );
}

function StateMarks({ unit, side, high, low }: { unit: Placed; /** Distance to the marks beside the unit. */ side: { x: number; y: number }; high: number; low: number }) {
  const { colours, palette } = useTheme();
  return (
    <>
      <Losses unit={unit} low={low} />
      {unit.shaken && <Badge x={-side.x} y={-side.y} text="!" fill={palette.primary.main} ink={colours.ground} />}
      {unit.command && (
        <g data-command={unit.command} transform={`translate(${side.x} ${-side.y - 0.3})`}>
          <rect x={-0.72} y={-0.45} width={1.44} height={0.9} fill={colours.sand} stroke={colours.ground} strokeWidth={0.1} />
          <text y={0.27} textAnchor="middle" fontSize={0.76} fontWeight={700} fill={colours.ground}>HQ</text>
        </g>
      )}
      {unit.watching && <circle cx={0} cy={-high - WATCH / 2} r={0.35} fill="none" stroke={colours.sand} strokeWidth={0.15} />}
      {unit.dugIn && <path d={`M${-side.x - 0.25} 0.9V${low + 1.2}H${side.x + 0.25}V0.9`} fill="none" stroke={colours.sand} strokeWidth={0.18} />}
    </>
  );
}

function UnitSymbol({ unit }: { unit: Placed }) {
  const { colours } = useTheme();
  return (
    <svg x={-0.75} y={-0.5} width={1.5} height={1} viewBox="0 0 60 40" color={colours.sand} fill="none" stroke="currentColor" strokeWidth={4} strokeLinejoin="round">
      <rect width={60} height={40} fill={colours.ground} stroke="none" />
      <rect x={2} y={2} width={56} height={36} />
      {natoSymbols[profileOf(unit, battleRules).type]}
    </svg>
  );
}

/** How much the box of a unit is turned: vehicles look along their length, and the others to the top of their box. */
const turnOf = (unit: Placed) => unit.angle + (isVehicle(unit, battleRules) ? 0 : 90);

/** The photograph fills the box, always horizontal. The symbol is seen when it cannot be loaded. */
function UnitPhoto({ unit }: { unit: Placed }) {
  const [hasFailed, setHasFailed] = useState(false);
  const profile = profileOf(unit, battleRules);
  const { width, height } = PHOTO;
  if (hasFailed) return <UnitSymbol unit={unit} />;
  return (
    <image
      x={-width / 2}
      y={-height / 2}
      width={width}
      height={height}
      href={profile.imageUrl ?? unitImageUrl(profile.faction, profile.id)}
      preserveAspectRatio="xMidYMid slice"
      onError={() => setHasFailed(true)}
    />
  );
}

const boxOf = (unit: Placed, view: BattleView) => (view === 'photos' ? PHOTO : sizeOf(unit, battleRules));

/** The frame of a unit, before turning it, and the point that shows its facing. Photographs do not turn: their point goes round them. */
function frameOf(unit: Placed, view: BattleView) {
  const { width, height } = boxOf(unit, view);
  const isPhoto = view === 'photos';
  const extra = unit.side === 1 ? 2 * DOUBLE : 0;
  const turn = isPhoto ? 0 : turnOf(unit);
  return { width, height, extra, turn, nose: noseOf(width + extra, height + extra, unit.angle - turn, NOSE[isPhoto ? 'photo' : 'symbol']) };
}

/** How far a unit and its point reach over and under its centre, whatever its facing. */
function reachOf(unit: Placed, view: BattleView): { high: number; low: number } {
  const { width, height, extra, turn, nose } = frameOf(unit, view);
  const radians = (turn * Math.PI) / 180;
  const box = (Math.abs(Math.cos(radians)) * (height + extra) + Math.abs(Math.sin(radians)) * (width + extra)) / 2;
  const tip = Math.sin((unit.angle * Math.PI) / 180) * Math.hypot(nose.tip.x, nose.tip.y);
  return { high: Math.max(box, -tip) + 0.15, low: Math.max(box, tip) + 0.15 };
}

/** Distance to the marks at the corners of a unit. */
const sideOf = (view: BattleView) => (view === 'photos' ? { x: 1.85, y: 1.35 } : { x: 1.45, y: 1.05 });

function UnitShape({ unit, colour, view }: { unit: Placed; colour: string; view: BattleView }) {
  const { colours } = useTheme();
  const isPhoto = view === 'photos';
  const isLong = isVehicle(unit, battleRules);
  const { width, height, extra, turn, nose } = frameOf(unit, view);
  const box = { x: -width / 2, y: -height / 2, width, height };
  const outer = { x: box.x - extra / 2, y: box.y - extra / 2, width: width + extra, height: height + extra };
  return (
    <>
      <g transform={`rotate(${turn})`}>
        {/* The dark edge parts it from the terrain. */}
        <path data-nose d={nose.path} fill={colour} stroke={colours.ground} style={{ ...outline(0.14), paintOrder: 'stroke' }} />
        <rect {...outer} fill={colours.ground} />
        {isPhoto && <UnitPhoto unit={unit} />}
        <rect {...box} fill="none" stroke={colour} style={outline(0.1)} />
        {/* The outline of side B is double. */}
        {unit.side === 1 && <rect {...outer} fill="none" stroke={colour} style={outline(0.08)} />}
        {!isPhoto && !isLong && <UnitSymbol unit={unit} />}
      </g>
      {/* The symbol of a vehicle does not turn with it. */}
      {!isPhoto && isLong && <UnitSymbol unit={unit} />}
      <StateMarks unit={unit} side={sideOf(view)} {...reachOf(unit, view)} />
    </>
  );
}

/** A unit that can still do something, with what it can do. It is beside it, where neither its facing nor its name reach. */
function PendingBadge({ unit, view, phase }: { unit: Placed; view: BattleView; phase: Phase }) {
  const { colours } = useTheme();
  const x = sideOf(view).x + 0.65;
  const looksThere = Math.cos((unit.angle * Math.PI) / 180) > 0.75;
  return (
    <g data-pending pointerEvents="none" transform={`translate(${looksThere ? -x : x} 0)`}>
      <circle r={PENDING} fill={colours.sand} stroke={colours.ground} strokeWidth={0.14} />
      <g transform="scale(0.044) translate(-12 -12)"><PendingIcon phase={phase} colour={colours.ground} /></g>
    </g>
  );
}

function Backing({ unit, view }: { unit: Placed; view: BattleView }) {
  const { colours } = useTheme();
  const { width, height } = boxOf(unit, view);
  return <rect x={-width / 2} y={-height / 2} width={width} height={height} transform={view === 'photos' ? undefined : `rotate(${turnOf(unit)})`} fill={colours.ground} />;
}

/** It grows with the unit until the map is twice as large, and then keeps its size on the screen. */
function UnitName({ name, y }: { name: string; y: number }) {
  const { colours } = useTheme();
  const shrink = 'max(1, var(--map-zoom, 1) / 2)';
  return (
    <text
      data-name
      y={y}
      opacity={NAME.opacity}
      textAnchor="middle"
      fill={colours.sand}
      stroke={colours.ground}
      strokeLinejoin="round"
      pointerEvents="none"
      style={{ fontSize: `calc(${NAME.size}px / ${shrink})`, fontWeight: 700, strokeWidth: `calc(0.22px / ${shrink})`, paintOrder: 'stroke' }}
    >
      {name}
    </text>
  );
}

export default function BattleUnits({ battle, view = 'symbols', hasNames = false, selectedId, targetIds, inRange, seen, pending, isMoving = false }: Props) {
  const { t } = useTranslation();
  const { colours, palette } = useTheme();
  const sideColours = [palette.info.main, palette.warning.main];
  const frontSpan = battleValues.frontArc / 2;
  const isStill = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hasChosen = battle.units.some((unit) => unit.id === selectedId && isPlaced(unit));
  /** The chosen unit stands out because the others are dimmed, except its targets and what it sees. */
  const opacityOf = ({ id }: BattleUnit) => (!hasChosen || id === selectedId || targetIds?.has(id) || inRange?.has(id) || seen?.has(id) ? undefined : DIMMED);
  return (
    <>
      {battle.units.filter((unit) => unit.status === 'destroyed' && unit.at && isVehicle(unit, battleRules)).map((unit) => (
        <g key={unit.id} opacity={opacityOf(unit)} role="img" aria-label={`${unitName(unit)}. ${t('battle.state.destroyed')}`}><Wreck unit={unit} /></g>
      ))}
      {battle.units.filter(isPlaced).map((unit) => {
        const isSelected = unit.id === selectedId;
        const high = reachOf(unit, view).high + (unit.watching ? WATCH : 0);
        const sight = seen?.get(unit.id);
        const isMarked = targetIds?.has(unit.id) || inRange?.has(unit.id);
        const seenColour = sight === 'cover' ? colours.sightCover : colours.sightOpen;
        const label = [t(`battle.side.${unit.side}`), unitName(unit), ...stateTexts(unit, battle, t), ...(sight ? [t(`battle.seen.${sight}`)] : [])].join('. ');
        return (
          <g key={unit.id} data-part={`unit:${unit.id}`} data-dimmed={opacityOf(unit) !== undefined || undefined} role="img" aria-label={label} transform={`translate(${unit.at.x} ${unit.at.y})`} style={{ cursor: 'pointer', transition: isMoving && !isStill ? 'transform 450ms ease-in-out' : undefined }}>
            {/* Easier to press than the unit. */}
            <circle r={1.7} fill="transparent" />
            {isSelected && !isInfantry(unit, battleRules) && (
              <path
                d={[-frontSpan, frontSpan].map((angle) => {
                  const turned = ((unit.angle + angle) * Math.PI) / 180;
                  return `M${Math.cos(turned) * 2.1} ${Math.sin(turned) * 2.1}L${Math.cos(turned) * 5} ${Math.sin(turned) * 5}`;
                }).join('')}
                stroke={colours.sand}
                strokeWidth={0.12}
                strokeDasharray="0.4 0.3"
                pointerEvents="none"
              />
            )}
            {/* The outline is that of what can be shot at, when it has one. With cover it is broken, as a sign apart from the colour. */}
            {sight && (
              <circle
                data-seen={sight}
                r={2.1}
                fill={seenColour}
                fillOpacity={0.35}
                stroke={isMarked ? 'none' : seenColour}
                strokeWidth={0.25}
                strokeDasharray={sight === 'cover' ? '0.9 0.42' : undefined}
              />
            )}
            {inRange?.has(unit.id) && !targetIds?.has(unit.id) && (
              <circle r={2.1} fill="none" stroke={palette.primary.main} strokeWidth={0.18} strokeDasharray="0.5 0.4" />
            )}
            {targetIds?.has(unit.id) && (
              <path d="M0 -2.6V-1.6M0 2.6V1.6M-2.6 0H-1.6M2.6 0H1.6" stroke={palette.primary.main} strokeWidth={0.35} />
            )}
            {targetIds?.has(unit.id) && <circle r={2.1} fill="none" stroke={palette.primary.main} strokeWidth={0.25} />}
            {/* The terrain is not seen through a dimmed unit. */}
            {opacityOf(unit) !== undefined && <Backing unit={unit} view={view} />}
            <g opacity={opacityOf(unit)}>
              <UnitShape unit={unit} colour={sideColours[unit.side]!} view={view} />
              {hasNames && <UnitName name={shortUnitName(unit)} y={-high - 0.15} />}
            </g>
            {pending?.has(unit.id) && <PendingBadge unit={unit} view={view} phase={battle.phase} />}
          </g>
        );
      })}
    </>
  );
}
