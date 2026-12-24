/**
 * TargetList - enemies that the chosen weapon can shoot at, with the best chance to hit each one.
 */
import { Box, List, ListItemButton, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import { isPlaced, type Placed } from '../../domain/battle/field';
import { bestMode, fireModes, weaponsOf } from '../../domain/battle/fire';
import { isRefusal, type Battle } from '../../domain/battle/types';
import { chanceText, reasonText, unitName } from '../../utils/battleText';

interface Props {
  battle: Battle;
  unit: Placed;
  weapon: number;
  targetId?: string;
  /** With this weapon the vehicle fires everything. */
  isFull: boolean;
  onTarget: (id: string) => void;
}

export default function TargetList({ battle, unit, weapon: index, targetId, isFull, onTarget }: Props) {
  const { t } = useTranslation();
  const weapon = battleRules.weapons.get(weaponsOf(unit, battleRules)[index]?.id ?? '');
  if (!weapon) return null;

  const plans = battle.units.filter(isPlaced).filter(({ side }) => side !== unit.side).flatMap((target) => {
    const modes = fireModes(battle, battleRules, unit, { weapon: index, target, isFull });
    const shot = bestMode(modes)?.shot;
    return shot ? [{ target, shot }] : [];
  });
  const chanceOf = ({ shot }: (typeof plans)[number]) => (isRefusal(shot) ? -1 : shot.chance);
  return (
    <Box>
      <Typography sx={{ fontWeight: 600 }}>{weapon.name}</Typography>
      <Typography variant="body2" color="text.secondary">{t(targetId ? 'battle.fire.modeLater' : 'battle.fire.chooseTarget')}</Typography>
      <List dense component="div" aria-label={t('battle.fire.targets')} sx={{ mt: 1.5, maxHeight: 300, overflowY: 'auto', border: 1, borderColor: 'divider', py: 0 }}>
        {[...plans].sort((a, b) => chanceOf(b) - chanceOf(a)).map(({ target, shot }) => (
          <ListItemButton
            key={target.id}
            component="button"
            aria-pressed={target.id === targetId}
            selected={target.id === targetId}
            onClick={() => onTarget(target.id)}
            sx={{ width: '100%', font: 'inherit', textAlign: 'left', display: 'block' }}
          >
            <Typography component="span" sx={{ display: 'block', fontWeight: 600 }}>{unitName(target)}</Typography>
            <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block' }}>
              {isRefusal(shot) ? reasonText(shot, t) : chanceText(shot, t)}
            </Typography>
          </ListItemButton>
        ))}
      </List>
    </Box>
  );
}
