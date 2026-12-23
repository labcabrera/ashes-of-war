/**
 * BattleUnits - the units of a battle over its map. Each side has its outline, and each state its mark, so that they
 * can be told apart without colours.
 */
import { useTheme } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules, battleValues } from '../../data/battle';
import { fullHitPoints } from '../../domain/battle/fire';
import { isInfantry, isPlaced, isVehicle, profileOf, sizeOf, type Placed } from '../../domain/battle/field';
import type { Battle, BattleUnit } from '../../domain/battle/types';
import type { BattleView } from '../../hooks/useDisplaySettings';
import { stateTexts, unitName } from '../../utils/battleText';
import { unitImageUrl } from '../../utils/images';
import { natoSymbols } from '../symbols/NatoSymbol';

/** Size of the boxes with photographs, in inches. They are larger than the room that a unit takes, to be recognised. */
const PHOTO = { width: 3.2, height: 2.2 };
/** Room of the mark of a unit on watch, over it. */
const WATCH = 0.9;
/** Opacity of the units that have nothing to do with the chosen one. */
const DIMMED = 0.4;

interface Props {
  battle: Battle;
  /** Units are shown with their symbol or with their photograph. */
  view?: BattleView;
  selectedId?: string;
  /** Units that are shot at. */
  targetIds?: ReadonlySet<string>;
  /** Units that the chosen weapon can shoot at. */
  inRange?: ReadonlySet<string>;
  /** Units that can still do something in this phase. */
  pending?: ReadonlySet<string>;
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

function StateMarks({ unit, side, high, low }: { unit: Placed; /** Distance to the marks beside the unit. */ side: { x: number; y: number }; high: number; low: number }) {
  const { colours, palette } = useTheme();
  const share = unit.hitPoints / fullHitPoints(unit, battleRules);
  return (
    <>
      <rect x={-1.2} y={low} width={2.4} height={0.36} fill={colours.ground} stroke={colours.sand} strokeWidth={0.07} />
      <rect x={-1.2} y={low} width={2.4 * share} height={0.36} fill={colours.sand} />
      {unit.disorder > 0 && <Badge x={side.x} y={-side.y} text={String(unit.disorder)} fill={colours.ground} ink={colours.sand} />}
      {unit.shaken && <Badge x={-side.x} y={-side.y} text="!" fill={palette.primary.main} ink={colours.ground} />}
      {unit.watching && <circle cx={0} cy={-high - WATCH / 2} r={0.35} fill="none" stroke={colours.sand} strokeWidth={0.15} />}
      {unit.dugIn && <path d={`M${-side.x - 0.25} 0.9V${low + 0.55}H${side.x + 0.25}V0.9`} fill="none" stroke={colours.sand} strokeWidth={0.18} />}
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

/** The photograph fills the box and turns with it, but it is never upside down. The symbol is seen when it cannot be loaded. */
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
      transform={Math.cos((turnOf(unit) * Math.PI) / 180) < -0.001 ? 'rotate(180)' : undefined}
      href={profile.imageUrl ?? unitImageUrl(profile.faction, profile.id)}
      preserveAspectRatio="xMidYMid slice"
      onError={() => setHasFailed(true)}
    />
  );
}

const boxOf = (unit: Placed, view: BattleView) => (view === 'photos' ? PHOTO : sizeOf(unit, battleRules));

/** How far a unit and its arrow reach over and under its centre, whatever its facing. */
function reachOf(unit: Placed, view: BattleView): { high: number; low: number } {
  const { width, height } = boxOf(unit, view);
  const turn = (turnOf(unit) * Math.PI) / 180;
  const box = (Math.abs(Math.cos(turn)) * height + Math.abs(Math.sin(turn)) * width) / 2 + (unit.side === 1 ? 0.2 : 0);
  const arrow = Math.sin((unit.angle * Math.PI) / 180) * ((isVehicle(unit, battleRules) ? width : height) / 2 + 0.85);
  return { high: Math.max(box, -arrow) + 0.15, low: Math.max(box, arrow) + 0.15 };
}

function UnitShape({ unit, colour, view }: { unit: Placed; colour: string; view: BattleView }) {
  const { colours } = useTheme();
  const { width, height } = boxOf(unit, view);
  const isPhoto = view === 'photos';
  const isLong = isVehicle(unit, battleRules);
  const turn = turnOf(unit);
  const box = { x: -width / 2, y: -height / 2, width, height };
  return (
    <>
      <g transform={`rotate(${turn})`}>
        {isLong
          ? <path d={`M${width / 2} ${-height / 2}L${width / 2 + 0.75} 0L${width / 2} ${height / 2}Z`} fill={colour} />
          : <path d={`M-0.6 ${box.y - 0.1}L0 ${box.y - 0.85}L0.6 ${box.y - 0.1}Z`} fill={colour} />}
        <rect {...box} fill={colours.ground} />
        {isPhoto && <UnitPhoto unit={unit} />}
        <rect {...box} fill="none" stroke={colour} strokeWidth={0.2} />
        {/* The outline of side B is double. */}
        {unit.side === 1 && <rect x={box.x - 0.25} y={box.y - 0.25} width={width + 0.5} height={height + 0.5} fill="none" stroke={colour} strokeWidth={0.1} />}
        {!isPhoto && !isLong && <UnitSymbol unit={unit} />}
      </g>
      {/* The symbol of a vehicle does not turn with it. */}
      {!isPhoto && isLong && <UnitSymbol unit={unit} />}
      <StateMarks unit={unit} side={isPhoto ? { x: 2, y: 1.5 } : { x: 1.45, y: 1.05 }} {...reachOf(unit, view)} />
    </>
  );
}

function Backing({ unit, view }: { unit: Placed; view: BattleView }) {
  const { colours } = useTheme();
  const { width, height } = boxOf(unit, view);
  return <rect x={-width / 2} y={-height / 2} width={width} height={height} transform={`rotate(${turnOf(unit)})`} fill={colours.ground} />;
}

export default function BattleUnits({ battle, view = 'symbols', selectedId, targetIds, inRange, pending }: Props) {
  const { t } = useTranslation();
  const { colours, palette } = useTheme();
  const sideColours = [palette.info.main, palette.warning.main];
  const frontSpan = battleValues.frontArc / 2;
  const hasChosen = battle.units.some((unit) => unit.id === selectedId && isPlaced(unit));
  /** The chosen unit stands out because the others are dimmed, except its targets. */
  const opacityOf = ({ id }: BattleUnit) => (!hasChosen || id === selectedId || targetIds?.has(id) || inRange?.has(id) ? undefined : DIMMED);
  return (
    <>
      {battle.units.filter((unit) => unit.status === 'destroyed' && unit.at && isVehicle(unit, battleRules)).map((unit) => (
        <g key={unit.id} opacity={opacityOf(unit)} role="img" aria-label={`${unitName(unit)}. ${t('battle.state.destroyed')}`}><Wreck unit={unit} /></g>
      ))}
      {battle.units.filter(isPlaced).map((unit) => {
        const isSelected = unit.id === selectedId;
        const label = [t(`battle.side.${unit.side}`), unitName(unit), ...stateTexts(unit, battle, t)].join('. ');
        return (
          <g key={unit.id} data-part={`unit:${unit.id}`} data-dimmed={opacityOf(unit) !== undefined || undefined} role="img" aria-label={label} transform={`translate(${unit.at.x} ${unit.at.y})`} style={{ cursor: 'pointer' }}>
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
            </g>
            {pending?.has(unit.id) && (
              <path transform={`translate(0 ${-Math.max(1.45, reachOf(unit, view).high + (unit.watching ? WATCH : 0))})`} d="M-0.35 -0.55L0.35 -0.55L0 0Z" fill={colours.sand} />
            )}
          </g>
        );
      })}
    </>
  );
}
