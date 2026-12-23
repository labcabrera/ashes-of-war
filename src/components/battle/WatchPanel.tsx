/**
 * WatchPanel - the weapon that a unit on watch shoots at the enemy that has been seen. Its way of shooting is chosen with the dice.
 */
import { Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import type { Placed } from '../../domain/battle/field';
import { bestMode, fireModes, firingProblem, weaponsOf } from '../../domain/battle/fire';
import { isRefusal, type Battle } from '../../domain/battle/types';
import type { Point } from '../../domain/map/types';
import { chanceText, reasonText } from '../../utils/battleText';

interface Props {
  battle: Battle;
  unit: Placed;
  target: Placed;
  /** Where the target was seen. */
  at: Point;
  onShoot: (weapon: number, profile: string) => void;
}

export default function WatchPanel({ battle, unit, target, at, onShoot }: Props) {
  const { t } = useTranslation();
  const [choice, setChoice] = useState<number>();
  const problem = firingProblem(battle, unit, true);
  if (problem) return <Typography>{reasonText(problem, t)}</Typography>;

  const options = weaponsOf(unit, battleRules).flatMap(({ id }, weapon) => {
    const modes = fireModes(battle, battleRules, unit, { weapon, target, at, isWatch: true });
    const best = bestMode(modes);
    const first = modes.find(({ shot }) => !isRefusal(shot)) ?? best;
    return best && first ? [{ weapon, name: battleRules.weapons.get(id)?.name ?? id, profile: first.profile, shot: best.shot }] : [];
  });
  const current = options.find(({ weapon }) => weapon === choice) ?? options.find(({ shot }) => !isRefusal(shot)) ?? options[0];
  if (!current) return <Typography>{t('battle.fire.noWeapons')}</Typography>;
  return (
    <Box>
      <TextField select fullWidth size="small" label={t('battle.fire.weapon')} value={current.weapon} onChange={(event) => setChoice(Number(event.target.value))} sx={{ mb: 1.5 }}>
        {options.map(({ weapon, name }) => <MenuItem key={weapon} value={weapon} sx={{ whiteSpace: 'normal' }}>{name}</MenuItem>)}
      </TextField>
      <Typography>{isRefusal(current.shot) ? reasonText(current.shot, t) : chanceText(current.shot, t)}</Typography>
      <Button variant="contained" disabled={isRefusal(current.shot)} onClick={() => onShoot(current.weapon, current.profile.id)} sx={{ mt: 1.5 }}>
        {t('battle.fire.shoot')}
      </Button>
    </Box>
  );
}
