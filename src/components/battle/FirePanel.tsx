/**
 * FirePanel - chooses a weapon and a target, with the chance to hit of each one before shooting.
 */
import { Box, Button, List, ListItemButton, MenuItem, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { battleRules } from '../../data/battle';
import { isPlaced, isVehicle, profileOf, type Placed } from '../../domain/battle/field';
import { firingProblem, ignoredRules, impactFor, planShot, weaponsOf } from '../../domain/battle/fire';
import { isRefusal, type Battle } from '../../domain/battle/types';
import type { Point } from '../../domain/map/types';
import { formatDistance, reasonText, unitName, weaponText } from '../../utils/battleText';
import { formatModifier } from '../../utils/profileFormat';

export interface WeaponChoice {
  weapon: number;
  profile: string;
}

interface Props {
  battle: Battle;
  unit: Placed;
  /** What the player has chosen for this unit. */
  choice?: WeaponChoice;
  onChoose: (choice: WeaponChoice) => void;
  targetId?: string;
  onTarget: (id: string) => void;
  onShoot: (choice: WeaponChoice, targetId: string) => void;
  /** A shot from watch: at a single target, where it was seen. */
  watch?: { target: string; at: Point };
}

export default function FirePanel({ battle, unit, choice, onChoose, targetId, onTarget, onShoot, watch }: Props) {
  const { t } = useTranslation();
  const problem = firingProblem(battle, unit, watch !== undefined);
  if (problem) return <Typography>{reasonText(problem, t)}</Typography>;

  const targets = battle.units.filter(isPlaced).filter((other) => (watch ? other.id === watch.target : other.side !== unit.side));
  const options = weaponsOf(unit, battleRules).flatMap(({ id }, index) =>
    (battleRules.weapons.get(id)?.profiles ?? [])
      .filter(({ characteristics }) => !characteristics?.includes('anti-aircraft'))
      .map((profile) => ({ weapon: index, weaponId: id, profile })));
  const plan = ({ weapon, profile }: WeaponChoice, target: Placed) =>
    planShot(battle, battleRules, unit, { weapon, profile, target, at: watch?.at, isWatch: watch !== undefined });
  const canUse = (option: (typeof options)[number]) =>
    targets.some((target) => !isRefusal(plan({ weapon: option.weapon, profile: option.profile.id }, target)));

  const current = options.find(({ weapon, profile }) => weapon === choice?.weapon && profile.id === choice.profile) ?? options.find(canUse) ?? options[0];
  if (!current) return <Typography>{t('battle.fire.noWeapons')}</Typography>;
  const chosen = { weapon: current.weapon, profile: current.profile.id };
  const plans = targets.map((target) => ({ target, shot: plan(chosen, target) }));
  const chanceOf = ({ shot }: (typeof plans)[number]) => (isRefusal(shot) ? -1 : shot.chance);
  const sorted = [...plans].sort((a, b) => chanceOf(b) - chanceOf(a));
  const aimed = plans.find(({ target }) => target.id === (watch?.target ?? targetId));
  const ignored = ignoredRules(battleRules.weapons.get(current.weaponId)!, current.profile, battleRules);

  const impact = aimed && current.profile.penetration && (isVehicle(aimed.target, battleRules) || current.profile.suppressionModifier === undefined)
    && !profileOf(aimed.target, battleRules).type.startsWith('infantry')
    ? impactFor(aimed.target, unit.at, current.profile, battleRules, watch?.at)
    : undefined;

  return (
    <Box>
      <TextField
        select
        fullWidth
        size="small"
        label={t('battle.fire.weapon')}
        value={`${current.weapon}:${current.profile.id}`}
        onChange={(event) => {
          const [weapon, ...profile] = event.target.value.split(':');
          onChoose({ weapon: Number(weapon), profile: profile.join(':') });
        }}
      >
        {options.map(({ weapon, weaponId, profile }) => (
          <MenuItem key={`${weapon}:${profile.id}`} value={`${weapon}:${profile.id}`} sx={{ whiteSpace: 'normal' }}>{weaponText(weaponId, profile.id, t)}</MenuItem>
        ))}
      </TextField>
      {ignored.length > 0 && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{t('battle.fire.ignored', { rules: ignored.join(', ') })}</Typography>}

      {!watch && (
        <List dense component="div" aria-label={t('battle.fire.targets')} sx={{ mt: 1, maxHeight: 230, overflowY: 'auto', border: 1, borderColor: 'divider', py: 0 }}>
          {sorted.map(({ target, shot }) => (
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
                {isRefusal(shot)
                  ? reasonText(shot, t)
                  : t('battle.fire.chance', { distance: formatDistance(shot.distance), chance: Math.round(shot.chance * 100) })}
              </Typography>
            </ListItemButton>
          ))}
        </List>
      )}

      {aimed ? (
        <Box sx={{ mt: 1.5 }}>
          <Typography sx={{ fontWeight: 600 }}>{unitName(aimed.target)}</Typography>
          {isRefusal(aimed.shot) ? (
            <Typography>{reasonText(aimed.shot, t)}</Typography>
          ) : (
            <>
              <Typography>{t('battle.fire.chance', { distance: formatDistance(aimed.shot.distance), chance: Math.round(aimed.shot.chance * 100) })}</Typography>
              <Typography variant="body2" color="text.secondary">
                {t(aimed.shot.need <= 2 ? 'battle.fire.always' : 'battle.fire.need', {
                  shots: aimed.shot.shots, toHit: profileOf(aimed.target, battleRules).toHit, need: aimed.shot.need,
                })}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {aimed.shot.modifiers.map(({ key, value }) => `${t(`battle.modifier.${key}`)} ${formatModifier(value)}`).join(', ')}
              </Typography>
              {impact && (
                <Typography variant="body2" color="text.secondary">
                  {t('battle.fire.armour', {
                    penetration: impact.angle ? `${impact.penetration} ${formatModifier(impact.angle)}` : impact.penetration,
                    armour: impact.armour,
                    facing: t(`battle.facing.${impact.facing}`),
                  })}
                </Typography>
              )}
            </>
          )}
          <Button variant="contained" disabled={isRefusal(aimed.shot)} onClick={() => onShoot(chosen, aimed.target.id)} sx={{ mt: 1.5 }}>
            {t('battle.fire.shoot')}
          </Button>
        </Box>
      ) : (
        <Typography color="text.secondary" sx={{ mt: 1.5 }}>{t('battle.fire.chooseTarget')}</Typography>
      )}
    </Box>
  );
}
