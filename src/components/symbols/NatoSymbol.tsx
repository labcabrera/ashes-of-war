/**
 * NatoSymbol - NATO-style map symbol of a unit type or role, drawn in the current text colour.
 *
 * The basic shapes follow APP-6 (https://en.wikipedia.org/wiki/NATO_Joint_Military_Symbology): crossed
 * bandoliers for infantry, tank treads, a cannonball for artillery, a protective dome for air defence, a piercing
 * point for anti-tank, a sideways E for engineers, a cross for medics, a sabre strap for reconnaissance, a wheel for
 * transport, a projectile with an arrow for mortars and wheels for motorised units. The rest combine those shapes
 * for this game and are not official: assault gun, rifle, assault, machine gun, infantry anti-tank, sniper,
 * aircraft, airborne, command and the bar of armoured infantry.
 */
import type { ReactNode } from 'react';
import type { UnitRole, UnitType } from '../../domain/types';

export type SymbolId = UnitType | UnitRole;

const infantry = <path d="M2 2 58 38M58 2 2 38" />;
const armour = <rect x="13" y="11" width="34" height="18" rx="9" />;
const antiTank = <path d="M2 38 30 2 58 38" />;
const dome = <path d="M2 38Q30 14 58 38" />;
const shell = <circle cx="30" cy="20" r="4" fill="currentColor" />;
const arrow = <path d="M30 33V8M24 14 30 7 36 14" />;

export const natoSymbols: Record<SymbolId, ReactNode> = {
  infantry,
  tank: armour,
  'tank-destroyer': <>{armour}{antiTank}</>,
  'assault-gun': <>{armour}<path d="M30 20H56" /></>,
  'sp-artillery': <>{armour}{shell}</>,
  'sp-anti-aircraft': <><rect x="13" y="7" width="34" height="16" rx="8" />{dome}</>,
  mechanised: <>{infantry}{armour}</>,
  motorised: <>{infantry}<circle cx="22" cy="34" r="3.5" /><circle cx="38" cy="34" r="3.5" /></>,
  'towed-artillery': shell,
  'towed-anti-tank': antiTank,
  'towed-anti-aircraft': dome,
  aircraft: <path d="M30 20 14 13V27L46 13V27Z" fill="currentColor" />,
  command: (
    <text x="30" y="27" textAnchor="middle" fontSize="20" fontWeight="700" fontFamily="sans-serif" fill="currentColor" stroke="none">
      HQ
    </text>
  ),
  rifle: <>{infantry}<path d="M30 4V12M30 28V36" /></>,
  assault: <>{infantry}<path d="M42 12 54 20 42 28Z" fill="currentColor" /></>,
  'armoured-infantry': <>{infantry}{armour}<path d="M9 2V38" /></>,
  airborne: <>{infantry}<path d="M18 36Q24 27 30 36Q36 27 42 36" /></>,
  'machine-gun': <>{arrow}<path d="M20 33H40" /></>,
  mortar: <><path d="M30 25V7M24 13 30 6 36 13" /><circle cx="30" cy="30" r="5" /></>,
  'anti-tank': <><path d="M30 33V8M22 16 30 7 38 16M22 24 30 15 38 24" /></>,
  sniper: <><circle cx="30" cy="20" r="9" /><path d="M30 6V34M16 20H44" /></>,
  engineer: <path d="M16 28V13H44V28M30 13V28" />,
  medic: <path d="M30 2V38M2 20H58" />,
  reconnaissance: <path d="M2 38 58 2" />,
  transport: <><circle cx="30" cy="20" r="11" /><path d="M30 9V31M19 20H41M22 12 38 28M38 12 22 28" /></>,
};

interface Props {
  symbol: SymbolId;
  width?: number;
  /** Text equivalent. Without one the symbol is decorative. */
  label?: string;
}

export default function NatoSymbol({ symbol, width = 42, label }: Props) {
  return (
    <svg
      viewBox="0 0 60 40"
      width={width}
      height={(width * 2) / 3}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
      style={{ flexShrink: 0 }}
      data-symbol={symbol}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <rect x="2" y="2" width="56" height="36" />
      {natoSymbols[symbol]}
    </svg>
  );
}
