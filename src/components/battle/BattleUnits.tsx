/**
 * BattleUnits - the units of a battle over its map. Each side has its outline, and each state its mark, so that they
 * can be told apart without colours.
 */
import { useTheme } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { battleRules, battleValues } from '../../data/battle';
import { fullHitPoints } from '../../domain/battle/fire';
import { isInfantry, isPlaced, isVehicle, profileOf, sizeOf, type Placed } from '../../domain/battle/field';
import type { Battle, BattleUnit } from '../../domain/battle/types';
import { stateTexts, unitName } from '../../utils/battleText';
import { natoSymbols } from '../symbols/NatoSymbol';

interface Props {
  battle: Battle;
  selectedId?: string;
  targetId?: string;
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

function UnitShape({ unit, colour }: { unit: Placed; colour: string }) {
  const { colours, palette } = useTheme();
  const { width, height } = sizeOf(unit, battleRules);
  const hasFacing = !isInfantry(unit, battleRules);
  const box = { x: -width / 2, y: -height / 2, width, height };
  const share = unit.hitPoints / fullHitPoints(unit, battleRules);
  // Below the unit whatever its facing.
  const low = hasFacing ? Math.max(0.75, Math.abs(Math.sin((unit.angle * Math.PI) / 180)) * (width / 2) + 0.15) : height / 2 + 0.15;
  return (
    <>
      <g transform={`rotate(${hasFacing ? unit.angle : 0})`}>
        {hasFacing && <path d={`M${width / 2} ${-height / 2}L${width / 2 + 0.75} 0L${width / 2} ${height / 2}Z`} fill={colour} />}
        <rect {...box} fill={colours.ground} stroke={colour} strokeWidth={0.2} />
        {/* The outline of side B is double. */}
        {unit.side === 1 && <rect x={box.x - 0.25} y={box.y - 0.25} width={width + 0.5} height={height + 0.5} fill="none" stroke={colour} strokeWidth={0.1} />}
      </g>
      {/* The symbol is always upright. */}
      <svg x={-0.75} y={-0.5} width={1.5} height={1} viewBox="0 0 60 40" color={colours.sand} fill="none" stroke="currentColor" strokeWidth={4} strokeLinejoin="round">
        <rect width={60} height={40} fill={colours.ground} stroke="none" />
        <rect x={2} y={2} width={56} height={36} />
        {natoSymbols[profileOf(unit, battleRules).type]}
      </svg>
      <rect x={-1.2} y={low} width={2.4} height={0.36} fill={colours.ground} stroke={colours.sand} strokeWidth={0.07} />
      <rect x={-1.2} y={low} width={2.4 * share} height={0.36} fill={colours.sand} />
      {unit.disorder > 0 && <Badge x={1.45} y={-1.05} text={String(unit.disorder)} fill={colours.ground} ink={colours.sand} />}
      {unit.shaken && <Badge x={-1.45} y={-1.05} text="!" fill={palette.primary.main} ink={colours.ground} />}
      {unit.watching && <circle cx={0} cy={-1.25} r={0.35} fill="none" stroke={colours.sand} strokeWidth={0.15} />}
      {unit.dugIn && <path d="M-1.7 0.9V1.7H1.7V0.9" fill="none" stroke={colours.sand} strokeWidth={0.18} />}
    </>
  );
}

export default function BattleUnits({ battle, selectedId, targetId, pending }: Props) {
  const { t } = useTranslation();
  const { colours, palette } = useTheme();
  const sideColours = [palette.info.main, palette.warning.main];
  const frontSpan = battleValues.frontArc / 2;
  return (
    <>
      {battle.units.filter((unit) => unit.status === 'destroyed' && unit.at && isVehicle(unit, battleRules)).map((unit) => (
        <g key={unit.id} role="img" aria-label={`${unitName(unit)}. ${t('battle.state.destroyed')}`}><Wreck unit={unit} /></g>
      ))}
      {battle.units.filter(isPlaced).map((unit) => {
        const isSelected = unit.id === selectedId;
        const label = [t(`battle.side.${unit.side}`), unitName(unit), ...stateTexts(unit, battle, t)].join('. ');
        return (
          <g key={unit.id} data-part={`unit:${unit.id}`} role="img" aria-label={label} transform={`translate(${unit.at.x} ${unit.at.y})`} style={{ cursor: 'pointer' }}>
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
              />
            )}
            {isSelected && <circle r={2.1} fill="none" stroke={colours.sand} strokeWidth={0.25} />}
            {unit.id === targetId && (
              <path d="M0 -2.6V-1.6M0 2.6V1.6M-2.6 0H-1.6M2.6 0H1.6" stroke={palette.primary.main} strokeWidth={0.35} />
            )}
            {unit.id === targetId && <circle r={2.1} fill="none" stroke={palette.primary.main} strokeWidth={0.25} />}
            <UnitShape unit={unit} colour={sideColours[unit.side]!} />
            {pending?.has(unit.id) && <path d="M-0.35 -2L0.35 -2L0 -1.45Z" fill={colours.sand} />}
          </g>
        );
      })}
    </>
  );
}
