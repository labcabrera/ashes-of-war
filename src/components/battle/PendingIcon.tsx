/**
 * PendingIcon - what a unit can still do in a phase: placing it, moving, an action or shooting. It is drawn in a box of 24 by 24.
 */
import type { Phase } from '../../domain/battle/types';

const CIRCLE = 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16zM12 7a5 5 0 1 1 0 10a5 5 0 1 1 0-10z';
const PATHS: Partial<Record<Phase, string>> = {
  deployment: 'M10 2h4v9h4.5L12 18.5L5.5 11H10zM4 20h16v2.5H4z',
  movement: 'M12 1l5 5.5h-3.4v3.9h3.9V7L23 12l-5.5 5v-3.4h-3.9v3.9H17L12 23l-5-5.5h3.4v-3.9H6.500V17L1 12l5.500-5v3.400h3.900V6.500H7z',
  actions: 'M14.500 1L4 14h6.500L8.500 23L20 9.500h-7z',
  combat: `${CIRCLE}M10.750 1h2.500v5h-2.500zM10.750 18h2.500v5h-2.500zM1 10.750h5v2.500H1zM18 10.750h5v2.500h-5zM10.500 10.500h3v3h-3z`,
};

export default function PendingIcon({ phase, colour = 'currentColor' }: { phase: Phase; colour?: string }) {
  return <path d={PATHS[phase]} fill={colour} fillRule="evenodd" />;
}
