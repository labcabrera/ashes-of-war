/**
 * DieFace - one face of a D6, or an empty one when it has not been rolled.
 */
import { useTheme } from '@mui/material';

const [LOW, MIDDLE, HIGH] = [11, 20, 29];
const CORNERS = [[LOW, LOW], [HIGH, HIGH]];
const PIPS: Record<number, number[][]> = {
  1: [[MIDDLE, MIDDLE]],
  2: CORNERS,
  3: [...CORNERS, [MIDDLE, MIDDLE]],
  4: [...CORNERS, [HIGH, LOW], [LOW, HIGH]],
  5: [...CORNERS, [HIGH, LOW], [LOW, HIGH], [MIDDLE, MIDDLE]],
  6: [...CORNERS, [HIGH, LOW], [LOW, HIGH], [LOW, MIDDLE], [HIGH, MIDDLE]],
};

interface Props {
  value?: number;
  size?: number;
  /** Without it, the die is only a drawing beside its text. */
  label?: string;
  /** Drawn as an outline, for a result that fails. */
  isFaint?: boolean;
}

export default function DieFace({ value, size = 44, label, isFaint = false }: Props) {
  const { colours } = useTheme();
  const isFilled = value !== undefined && !isFaint;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" data-face={value} style={{ display: 'block', flex: 'none' }} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <rect
        x={2}
        y={2}
        width={36}
        height={36}
        rx={7}
        fill={isFilled ? colours.sand : colours.ground}
        stroke={isFilled ? colours.sand : colours.muted}
        strokeWidth={2}
        strokeDasharray={value === undefined ? '4 3' : undefined}
      />
      {(PIPS[value ?? 0] ?? []).map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={3.7} fill={isFilled ? colours.ground : colours.muted} />)}
    </svg>
  );
}
