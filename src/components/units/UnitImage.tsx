/**
 * UnitImage - photograph of a unit, or the emblem of its faction if there is none.
 */
import type { ComponentProps } from 'react';
import type { Unit } from '../../domain/types';
import { unitImageUrl } from '../../utils/images';
import Photo from '../common/Photo';

type Props = { unit: Unit } & Omit<ComponentProps<typeof Photo>, 'src' | 'faction'>;

export default function UnitImage({ unit, ...props }: Props) {
  return <Photo src={unit.imageUrl ?? unitImageUrl(unit.faction, unit.id)} faction={unit.faction} {...props} />;
}
