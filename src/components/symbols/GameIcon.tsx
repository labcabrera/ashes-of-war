/**
 * GameIcon - the icons of the game: what a unit and its weapons are worth, the sections of the application and what is added to
 * a roll. They have no background and take the colour of the text. Each one always goes beside its text, so it is hidden from
 * screen readers. The types of unit are not here: they have their own symbols, in `NatoSymbol`.
 *
 * They are drawn in a box of 24 by 24, with lines of 2.
 */
import { Box, SvgIcon, type SvgIconProps } from '@mui/material';
import type { ReactNode } from 'react';
import type { RollPart } from '../../domain/battle/dice';

const solid = (d: string) => <path d={d} fill="currentColor" stroke="none" />;
const dot = (cx: number, cy: number, r = 1.5) => <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />;
const shield = <path d="M12 2.5 20 5.5V11C20 16 17 19.7 12 21.5C7 19.7 4 16 4 11V5.5Z" />;
const die = <rect x="3" y="3" width="18" height="18" rx="3" />;
const movement = <>{solid('M9 9.5H14V5L22 12L14 19V14.5H9z')}<path d="M2 8H7M1 12H6M2 16H7" /></>;

/** Values of a unit and of its weapons, and the resources that it needs. */
const statIcons = {
  cost: <><circle cx="12" cy="12" r="9.5" />{solid('M12 5.5 13.8 9.8 18.3 10.2 14.9 13.1 15.9 17.5 12 15.2 8.1 17.5 9.1 13.1 5.7 10.2 10.2 9.8z')}</>,
  toHit: <><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="12" r="5" />{dot(12, 12, 1.8)}</>,
  hitPoints: <path d="M12 20.5 4 12.5A4.9 4.9 0 0 1 12 6.7A4.9 4.9 0 0 1 20 12.5Z" />,
  resilience: <>{solid('M4 14A8 9.5 0 0 1 20 14z')}<path d="M2 16H22M7 17Q8 21 12 21Q16 21 17 17" /></>,
  recover: <><path d="M19.5 13A7.5 7.5 0 1 1 17 6.4" />{solid('M20.5 2V9.5H13z')}</>,
  morale: <><path d="M5 22V2" />{solid('M6 3H21L17 8L21 13H6z')}</>,
  members: <><circle cx="9" cy="7" r="3.5" /><path d="M2.5 20V18A6.5 5 0 0 1 15.5 18V20M15.5 4A3.2 3.2 0 0 1 15.5 10M18 13.6Q21.5 15 21.5 18V20" /></>,
  baseCount: <><ellipse cx="12" cy="18" rx="10" ry="4" />{dot(12, 4.5, 2.8)}{solid('M8.5 8.5H15.5L14.5 18H9.5z')}</>,
  movement,
  tactical: <path d="M8.5 4L16.5 12L8.5 20" />,
  cruise: <path d="M4.5 4L12.5 12L4.5 20M11.5 4L19.5 12L11.5 20" />,
  dash: <path d="M1.5 4L9.5 12L1.5 20M8 4L16 12L8 20M14.5 4L22.5 12L14.5 20" />,
  weapons: <g transform="rotate(45 12 12)"><path d="M8 14V8Q8.5 3.5 12 0.5Q15.5 3.5 16 8V14z" />{solid('M7 15.5H17V23H7z')}</g>,
  shots: <>{[2, 9.5, 17].map((x) => <g key={x} transform={`translate(${x} 0)`}>{solid('M0 15V9Q0 5 2.5 3Q5 5 5 9V15zM0 16.5H5V21H0z')}</g>)}</>,
  range: <path d="M2 7.5H22V16.5H2zM6 8V11.5M10 8V13M14 8V11.5M18 8V13" />,
  ownGunner: <>{dot(7.5, 5.5, 3.5)}{solid('M2 21V14Q2 10.5 7.5 10.5Q13 10.5 13 14V21z')}<path d="M14 14H23M17 11V17" /></>,
  fuel: <path d="M5 7H15L19 11V21.5H5zM7 7V3H13V7M8.5 11.5L15.5 18M15.5 11.5L8.5 18" />,
  logistics: <path d="M3 4H21V20H3zM3 8.5H21M3 15.5H21M6 15.5L18 8.5" />,
  coverLight: <>{solid('M12 1.5L20 15H4z')}<path d="M12 14V22M5 21H19" /></>,
  coverHeavy: <path d="M2 11.5L12 3L22 11.5M5 10V21H19V10M10 21V14.5H14V21" />,
  coverFortified: <><path d="M2 20V14L6 7H18L22 14V20z" />{solid('M7 11.5H17V15H7z')}</>,
  intelligence: <><path d="M1.5 12Q12 1.5 22.5 12Q12 22.5 1.5 12z" />{dot(12, 12, 3.2)}</>,
} satisfies Record<string, ReactNode>;

/** What is added to a roll. A new modifier needs its icon here. */
const partIcons: Record<RollPart['key'], ReactNode> = {
  ballistic: <><path d="M2.5 20Q8 1 18 13" />{solid('M21.5 18.5 13 15.5 20 9.5z')}</>,
  distance: <path d="M2.5 4V20M21.5 4V20M5 12H19M9 7.5L4.5 12L9 16.5M15 7.5L19.5 12L15 16.5" />,
  cover: <path d="M2.5 5H21.5V20H2.5zM2.5 10H21.5M2.5 15H21.5M12 5V10M7 10V15M17 10V15M12 15V20" />,
  pace: movement,
  disorder: <>{solid('M2 3H9.5V10.5H2zM2 14H9.5V21.5H2zM13.5 14H21V21.5H13.5z')}<path d="M14.3 4.2L20.2 2.7L21.7 8.6L15.8 10.1z" /></>,
  exposed: <>{shield}<path d="M13.5 3L9.5 9.5L14.5 12.5L11 21" /></>,
  open: <>{dot(12, 5, 2.8)}{solid('M8.5 9H15.5L14.5 20H9.5z')}<path d="M1 21H23M1 12H6M3.5 9L6.5 12L3.5 15M23 12H18M20.5 9L17.5 12L20.5 15" /></>,
  raised: <>{solid('M1 21.5L8.5 9L12.5 15L15 12L23 21.5z')}<path d="M18 10V3M14.5 6.5L18 3L21.5 6.5" /></>,
  aim: <><circle cx="12" cy="12" r="7" /><path d="M12 1V8M12 16V23M1 12H8M16 12H23" />{dot(12, 12)}</>,
  watch: <><circle cx="6.5" cy="16" r="4.5" /><circle cx="17.5" cy="16" r="4.5" /><path d="M2.5 14L5 4H9V13M21.5 14L19 4H15V13M9 9H15" /></>,
  smoke: <path d="M7 19.5A4.7 4.7 0 0 1 6.3 10.2A6 6 0 0 1 17.7 9.5A5 5 0 0 1 17.5 19.5z" />,
  fullFire: <>{[4, 12, 20].map((x) => <g key={x}>{solid(`M${x - 2.5} 12V7Q${x - 2.5} 4 ${x} 1.5Q${x + 2.5} 4 ${x + 2.5} 7V12z`)}</g>)}<path d="M12 14.5V22M8 18.5L12 22.5L16 18.5" /></>,
  rolled: <>{die}{[7.5, 12, 16.5].flatMap((y) => [8.5, 15.5].map((x) => <g key={`${x}-${y}`}>{dot(x, y)}</g>))}</>,
  suppression: <path d="M4.5 2.5L12 8L19.5 2.5M4.5 9.5L12 15L19.5 9.5M2 20.5H22" />,
  explosive: <>{dot(9.5, 15, 7.5)}<path d="M14 10.5L17.5 7M18 1V4.5M23 6H19.5" /></>,
  damage: solid('M12 1.5 13.8 6.5 18.2 3.5 16.7 8.6 22 8.8 17.8 12 22 15.2 16.7 15.4 18.2 20.5 13.8 17.5 12 22.5 10.2 17.5 5.8 20.5 7.3 15.4 2 15.2 6.2 12 2 8.8 7.3 8.6 5.8 3.5 10.2 6.5z'),
  excess: <><path d="M2 14H8.5M15.5 14H22M12 22V9" />{solid('M6.5 10L12 1.5L17.5 10z')}</>,
  normal: <path d="M3.5 8.5H20.5M3.5 15.5H20.5" />,
  critical: <path d="M3.5 6H20.5M3.5 12H20.5M3.5 18H20.5" />,
  penetration: <>{solid('M9 1.5H14V8.5H9zM9 15.5H14V22.5H9z')}<path d="M1 12H17" />{solid('M16 7L23 12L16 17z')}</>,
  angle: <path d="M22 20H3.5L16.5 4M13.5 20A10 10 0 0 0 9.8 12.3" />,
  margin: solid('M2 15H7V22H2zM9.5 9H14.5V22H9.5zM17 2H22V22H17z'),
  dieModifier: <>{die}<path d="M12 7V14M8.5 10.5H15.5M8.5 17H15.5" /></>,
  penetrationDie: <><path d="M9 8V5A2 2 0 0 1 11 3H20A2 2 0 0 1 22 5V19A2 2 0 0 1 20 21H11A2 2 0 0 1 9 19V16M1 12H9" />{solid('M8 8L14 12L8 16z')}{dot(18, 7)}{dot(18, 17)}</>,
  armour: <>{shield}{solid('M12 3V21C16.5 19.3 19.5 16 19.5 11V6z')}</>,
  command: <><path d="M4 11H20V21H4zM7 11V2M12 7A4 4 0 0 1 12 1M16 7.5A5 5 0 0 0 16 0.5" />{dot(14, 4, 1.4)}<path d="M7 14.5H11M7 17.5H11" />{dot(16, 16, 2)}</>,
};

/** Sections of the application. */
const sectionIcons = {
  rules: <path d="M12 6Q8 3 2 4V19Q8 18 12 21Q16 18 22 19V4Q16 3 12 6zM12 6V21" />,
  units: <g transform="rotate(25 12 12)"><path d="M7 11A5 5 0 0 1 17 11V18A5 5 0 0 1 7 18zM9.5 15H14.5M9.5 18.5H14.5M12 10V5" />{dot(12, 10.5)}</g>,
  companies: <>{solid('M8.5 2H15.5V8H8.5zM1 16H7.5V22H1zM8.75 16H15.25V22H8.75zM16.5 16H23V22H16.5z')}<path d="M12 8V16M4.2 16V12H19.8V16" /></>,
  armyBuilder: <><path d="M4 4.5H20V22H4zM7 11L8.5 12.5L11 9.5M13 11.5H17.5M7 17L8.5 18.5L11 15.5M13 17.5H17.5" />{solid('M8 1.5H16V6.5H8z')}</>,
  maps: <path d="M2 6L9 3L15 6L22 3V18L15 21L9 18L2 21zM9 3V18M15 6V21" />,
  battles: <path d="M3 3L17 17M21 3L7 17M13 20L20 13M11 20L4 13M17 17L21.5 21.5M7 17L2.5 21.5" />,
  campaign: <><circle cx="4.5" cy="19" r="2.5" /><path d="M8.5 19H11.5M13.5 18L15 15.5M13 13L10.5 11M10 8L12.5 6M15.5 2.5L21.5 8.5M21.5 2.5L15.5 8.5" /></>,
  wiki: <path d="M3 3H8V20H3zM8 6H13V20H8zM14.5 5.5L18.5 4.5L22 19L18 20zM1 21H23M3 7H8" />,
} satisfies Record<string, ReactNode>;

export const gameIcons = { ...statIcons, ...partIcons, ...sectionIcons };
export type GameIconId = keyof typeof gameIcons;
export type SectionId = keyof typeof sectionIcons;

interface Props extends Omit<SvgIconProps, 'children'> {
  icon: GameIconId;
}

export default function GameIcon({ icon, ...props }: Props) {
  return (
    <SvgIcon data-icon={icon} {...props}>
      <g fill="none" stroke="currentColor" strokeWidth={2}>{gameIcons[icon]}</g>
    </SvgIcon>
  );
}

interface LabelProps {
  icon: GameIconId;
  /** The icon goes over the name, for columns without room at its side. */
  isStacked?: boolean;
  children: ReactNode;
}

/** A name with its icon. */
export function IconLabel({ icon, isStacked = false, children }: LabelProps) {
  if (isStacked) {
    return (
      <>
        <GameIcon icon={icon} sx={{ display: 'inline-block', fontSize: '1.25em' }} />
        <Box component="span" sx={{ display: 'block' }}>{children}</Box>
      </>
    );
  }
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, verticalAlign: 'bottom' }}>
      <GameIcon icon={icon} sx={{ fontSize: '1.15em' }} />
      <span>{children}</span>
    </Box>
  );
}
