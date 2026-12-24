/**
 * WeaponProfilesTable - firing profiles of one or several weapons. Columns that no profile
 * uses are left out, and penetration without historical basis is marked.
 */
import {
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import type { UnitWeapon, Weapon } from '../../domain/types';
import { formatModifier, formatPenetration } from '../../utils/profileFormat';
import KeywordChips from '../keywords/KeywordChips';
import { IconLabel } from '../symbols/GameIcon';

interface Props {
  weapon: Weapon;
}

interface AssignedProps {
  /** Weapons of a unit: adds columns with the weapon and how it is mounted. */
  assignments: Array<UnitWeapon & { weapon?: Weapon }>;
  label: string;
}

export default function WeaponProfilesTable(props: Props | AssignedProps) {
  const { t } = useTranslation();
  const assigned = 'assignments' in props;
  const rows = assigned ? props.assignments : [{ id: props.weapon.id, count: 1, type: undefined, keywords: undefined, weapon: props.weapon }];
  const profiles = rows.flatMap(({ weapon }) => weapon?.profiles ?? []);
  const show = {
    penetration: profiles.some(({ penetration }) => penetration),
    damage: profiles.some(({ damage }) => damage !== undefined),
    suppression: profiles.some(({ suppressionModifier }) => suppressionModifier !== undefined),
    characteristics: profiles.some(({ characteristics }) => characteristics?.length),
  };
  const isHandWritten = profiles.some(({ penetration }) => penetration && !penetration.calculated);
  const exceptions = profiles.flatMap(({ id, name, penetration }) =>
    penetration?.calculated && penetration.exception ? [{ id, name, ...penetration.exception }] : [],
  );
  const optionalColumns = Object.values(show).filter(Boolean).length;

  return (
    <>
      <TableContainer>
        <Table size="small" aria-label={assigned ? props.label : undefined} sx={{ minWidth: assigned ? 980 : undefined }}>
          <TableHead sx={{ '& th': { verticalAlign: 'bottom' } }}>
            <TableRow>
              {assigned && <TableCell>{t('units.table.weapon')}</TableCell>}
              {assigned && <TableCell>{t('units.table.mount')}</TableCell>}
              <TableCell>{t('weapons.fireType')}</TableCell>
              <TableCell align="right"><IconLabel isStacked icon="shots">{t('weapons.shots')}</IconLabel></TableCell>
              <TableCell align="right"><IconLabel isStacked icon="ballistic">{t('weapons.ballistic')}</IconLabel></TableCell>
              <TableCell><IconLabel isStacked icon="range">{t('weapons.range')}</IconLabel></TableCell>
              {show.penetration && <TableCell align="right"><IconLabel isStacked icon="penetration">{t('weapons.penetration')}</IconLabel></TableCell>}
              {show.damage && <TableCell align="right"><IconLabel isStacked icon="damage">{t('weapons.damage')}</IconLabel></TableCell>}
              {show.suppression && <TableCell align="right"><IconLabel isStacked icon="suppression">{t('weapons.suppression')}</IconLabel></TableCell>}
              {show.characteristics && <TableCell>{t('weapons.characteristics')}</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.flatMap(({ id, count, type, keywords, weapon }) =>
              weapon ? (
                weapon.profiles.map((profile, index) => (
                  <TableRow key={`${type}-${id}-${profile.id}`}>
                    {assigned && (
                      <TableCell sx={{ minWidth: 200, fontWeight: 700 }}>
                        {index === 0 && `${count} x ${weapon.name}`}
                      </TableCell>
                    )}
                    {assigned && (
                      <TableCell sx={{ minWidth: 120 }}>
                        {index === 0 && <Chip label={t(`units.weaponMounts.${type}`)} size="small" variant="outlined" sx={{ mb: keywords ? 0.5 : 0 }} />}
                        {index === 0 && keywords && <KeywordChips keywords={keywords} />}
                      </TableCell>
                    )}
                    <TableCell>{profile.name}</TableCell>
                    <TableCell align="right">{profile.shots}</TableCell>
                    <TableCell align="right">{formatModifier(profile.ballistic)}</TableCell>
                    <TableCell>{profile.rangeModifier}</TableCell>
                    {show.penetration && (
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        {formatPenetration(profile.penetration)}
                      </TableCell>
                    )}
                    {show.damage && (
                      <TableCell align="right">{profile.damage === undefined ? '-' : formatModifier(profile.damage)}</TableCell>
                    )}
                    {show.suppression && <TableCell align="right">{profile.suppressionModifier ?? '-'}</TableCell>}
                    {show.characteristics && (
                      <TableCell>
                        {profile.characteristics?.length ? (
                          <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                            {profile.characteristics.map((characteristic) => (
                              <Chip key={characteristic} label={characteristic} size="small" variant="outlined" />
                            ))}
                          </Stack>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))
              ) : (
                <TableRow key={`${type}-${id}`}>
                  <TableCell>{`${count} x ${id}`}</TableCell>
                  <TableCell>{t(`units.weaponMounts.${type}`)}</TableCell>
                  <TableCell colSpan={4 + optionalColumns}>{t('units.detail.weaponUnavailable')}</TableCell>
                </TableRow>
              ),
            )}
          </TableBody>
        </Table>
      </TableContainer>
      {isHandWritten && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          * {t('weapons.noHistoricalBasis')}
        </Typography>
      )}
      {exceptions.map(({ id, name, reason, calculated }) => (
        <Typography key={id} variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          {name}: {t('units.detail.exceptions.calculated', { value: formatPenetration({ ...calculated, calculated: true }) })} —{' '}
          {reason}
        </Typography>
      ))}
    </>
  );
}
