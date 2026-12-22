/**
 * UnitTypeIcon - decorative icon of a unit type, in the style chosen in the display settings.
 */
import { Box } from '@mui/material';
import type { UnitType } from '../../domain/types';
import { useDisplaySettings } from '../../hooks/useDisplaySettings';
import { unitTypeIconUrl } from '../../utils/images';
import NatoSymbol from './NatoSymbol';

export default function UnitTypeIcon({ type, size }: { type: UnitType; size: number }) {
  const { unitTypeIconStyle } = useDisplaySettings();
  if (unitTypeIconStyle === 'nato') return <NatoSymbol symbol={type} width={size} />;
  return (
    <Box component="img" src={unitTypeIconUrl(type)} alt="" sx={{ width: size, height: size, objectFit: 'contain' }} />
  );
}
