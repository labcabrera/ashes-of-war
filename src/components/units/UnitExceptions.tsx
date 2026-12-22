/**
 * UnitExceptions - lists the values set by hand instead of calculated, with the calculated
 * value and the reason for each.
 */
import { Box, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { FACINGS, PACES, TERRAINS, type CalculatedValues, type Unit } from '../../domain/types';

type Translate = ReturnType<typeof useTranslation>['t'];

const movementText = (movement: CalculatedValues['movement'], t: Translate) =>
  PACES.map(
    (pace) => `${t(`units.detail.movement.${pace}`)} ${TERRAINS.map((terrain) => movement[pace][terrain]).join('/')}`,
  ).join(', ');

export default function UnitExceptions({ unit }: { unit: Unit }) {
  const { t } = useTranslation();
  const { cost, hitPoints, toHit, movement, armor } = unit.exceptions;
  const armourText = (value: (facing: (typeof FACINGS)[number]) => number | undefined) =>
    FACINGS.map(value).join('/');

  const rows = [
    cost && { label: t('common.cost'), used: unit.cost, calculated: cost.calculated, reason: cost.reason },
    hitPoints && {
      label: t('units.detail.hitPoints'),
      used: unit.hitPoints,
      calculated: hitPoints.calculated,
      reason: hitPoints.reason,
    },
    toHit && { label: t('units.detail.toHit'), used: unit.toHit, calculated: toHit.calculated, reason: toHit.reason },
    movement && {
      label: t('units.detail.movement.title'),
      used: movementText(unit.movement, t),
      calculated: movementText(movement.calculated, t),
      reason: movement.reason,
    },
    armor && {
      label: t('units.detail.armour'),
      used: armourText((facing) => unit.armor?.[facing].value),
      calculated: armourText((facing) => armor.calculated[facing]),
      reason: armor.reason,
    },
  ].filter((row) => row !== undefined);

  if (rows.length === 0) return null;

  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="caption" color="text.secondary">
        {t('units.detail.exceptions.title')}
      </Typography>
      {rows.map(({ label, used, calculated, reason }) => (
        <Typography key={label} variant="body2">
          <strong>
            {label}: {used}
          </strong>{' '}
          ({t('units.detail.exceptions.calculated', { value: calculated })}) — {reason}
        </Typography>
      ))}
    </Box>
  );
}
