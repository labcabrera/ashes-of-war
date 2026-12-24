/**
 * UnitRules - game values of the chosen unit, in the width of a panel: the same ones as in its page.
 */
import { Box, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { weaponsById } from '../../data/catalogue';
import { PACES, type Unit, type WeaponProfile } from '../../domain/types';
import { formatInches, formatModifier, formatPenetration } from '../../utils/profileFormat';
import KeywordChips from '../keywords/KeywordChips';
import GameIcon, { IconLabel, type GameIconId } from '../symbols/GameIcon';

const GROUNDS = ['road', 'crossCountry', 'rough'] as const;
const FACINGS = ['front', 'side', 'rear', 'exposed'] as const;
const tableSx = { '& th, & td': { px: 0.5, py: 0.5 }, '& th:first-of-type, & td:first-of-type': { pl: 0 } };

export default function UnitRules({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  const check = (value?: number) => (value === undefined ? '-' : `${value}+`);
  const figures: Array<{ icon: GameIconId; label: string; value: ReactNode }> = [
    { icon: 'toHit', label: t('units.detail.toHit'), value: unit.toHit },
    { icon: 'hitPoints', label: t('units.detail.hitPoints'), value: unit.hitPoints },
    { icon: 'resilience', label: t('units.detail.resilience'), value: check(unit.resilience) },
    { icon: 'recover', label: t('units.detail.recover'), value: check(unit.recover) },
    { icon: 'morale', label: t('units.detail.morale'), value: check(unit.morale) },
    { icon: 'cost', label: t('common.cost'), value: unit.cost },
    // The hit points are those of each base.
    ...(unit.type === 'infantry' ? [{ icon: 'members' as const, label: t('units.detail.members'), value: unit.members }, { icon: 'baseCount' as const, label: t('units.detail.baseCount'), value: unit.baseCount }] : []),
  ];
  const valuesOf = ({ shots, ballistic, rangeModifier, penetration, damage, suppressionModifier }: WeaponProfile) =>
    [
      `${t('weapons.shots')} ${shots}`,
      `${t('weapons.ballistic')} ${formatModifier(ballistic)}`,
      `${t('weapons.range')} ${rangeModifier}`,
      penetration && `${t('weapons.penetration')} ${formatPenetration(penetration)}`,
      damage !== undefined && `${t('weapons.damage')} ${formatModifier(damage)}`,
      suppressionModifier !== undefined && `${t('weapons.suppression')} ${suppressionModifier}`,
    ].filter(Boolean).join(' · ');

  return (
    <Box component="section" aria-label={t('units.detail.gameProfile')} sx={{ py: 1 }}>
      <Stack spacing={2}>
        <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1 }}>
          {figures.map(({ icon, label, value }) => (
            <Box key={label} sx={{ borderTop: 2, borderColor: 'secondary.main', pt: 0.5, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Typography component="dt" variant="body2" color="text.secondary" sx={{ lineHeight: 1.2 }}>{label}</Typography>
              <Typography component="dd" variant="h5" sx={{ m: 0, display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <GameIcon icon={icon} sx={{ fontSize: 20, color: 'secondary.main' }} />
                {value}
              </Typography>
            </Box>
          ))}
        </Box>

        <Table size="small" sx={tableSx}>
          <TableHead>
            <TableRow>
              <TableCell>{t('units.detail.movement.title')}</TableCell>
              {GROUNDS.map((ground) => <TableCell key={ground} align="right">{t(`units.detail.movement.${ground}`)}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {PACES.map((pace) => (
              <TableRow key={pace}>
                <TableCell><IconLabel icon={pace}>{t(`units.detail.movement.${pace}`)}</IconLabel></TableCell>
                {GROUNDS.map((ground) => <TableCell key={ground} align="right">{formatInches(unit.movement[pace][ground])}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {unit.armor && (
          <Box>
            <Typography variant="h6" component="h3"><IconLabel icon="armour">{t('units.detail.armour')}</IconLabel></Typography>
            <Table size="small" sx={tableSx}>
              <TableHead>
                <TableRow>{FACINGS.map((facing) => <TableCell key={facing}>{t(`units.detail.${facing}`)}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                <TableRow>{FACINGS.map((facing) => <TableCell key={facing}>{unit.armor![facing].value}</TableCell>)}</TableRow>
              </TableBody>
            </Table>
          </Box>
        )}

        <Box>
          <Typography variant="h6" component="h3"><IconLabel icon="weapons">{t('units.detail.weapons')}</IconLabel></Typography>
          {!unit.weapons?.length && <Typography variant="body2" color="text.secondary">{t('units.detail.unarmed')}</Typography>}
          <Stack spacing={1}>
            {unit.weapons?.map(({ id, count, type, keywords }) => {
              const weapon = weaponsById.get(id);
              return (
                <Box key={`${type}-${id}`} sx={{ borderTop: 1, borderColor: 'divider', pt: 0.75 }}>
                  <Typography sx={{ fontWeight: 700, lineHeight: 1.3 }}>{`${count} x ${weapon?.name ?? id}`}</Typography>
                  <Typography variant="body2" color="text.secondary">{t(`units.weaponMounts.${type}`)}</Typography>
                  {keywords && <Box sx={{ my: 0.5 }}><KeywordChips keywords={keywords} /></Box>}
                  {weapon?.profiles.map((profile) => (
                    <Box key={profile.id} sx={{ mt: 0.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{profile.name}</Typography>
                      <Typography variant="body2">{valuesOf(profile)}</Typography>
                      {profile.characteristics && profile.characteristics.length > 0 && (
                        <Typography variant="body2" color="text.secondary">{profile.characteristics.join(', ')}</Typography>
                      )}
                    </Box>
                  ))}
                </Box>
              );
            })}
          </Stack>
        </Box>

        {unit.keywords && unit.keywords.length > 0 && (
          <Box>
            <Typography variant="h6" component="h3" sx={{ mb: 0.5 }}>{t('units.detail.keywords')}</Typography>
            <KeywordChips keywords={unit.keywords} />
          </Box>
        )}
      </Stack>
    </Box>
  );
}
