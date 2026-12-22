/**
 * Names of the companies of a list and of their groups and slots.
 */
import type { TFunction } from 'i18next';
import { companiesById, unitsById } from '../../data/catalogue';
import type { CompanyProblem, GroupPosition, SlotPosition } from '../../domain/army/company';
import type { ArmyNode } from '../../domain/army/types';

export const companyName = ({ label, companyTypeId }: ArmyNode, t: TFunction): string =>
  label || companiesById.get(companyTypeId ?? '')?.name || t('army.company.free');

export const unitName = ({ label, unitId }: ArmyNode, t: TFunction): string =>
  label || unitsById.get(unitId ?? '')?.name || t('army.graph.unknownUnit');

export const slotName = (typeId: string, slotId: string, t: TFunction): string =>
  t(`companies.catalogue.${typeId}.slots.${slotId}`);

/** Name of a group or slot, numbered when there can be several. */
export function positionName(typeId: string, { rule, number }: GroupPosition | SlotPosition, t: TFunction): string {
  const name = slotName(typeId, rule.id, t);
  return rule.max > 1 ? `${name} ${number}` : name;
}

export const problemText = ({ reason, position }: CompanyProblem, t: TFunction): string => {
  const unit = position.node ? unitName(position.node, t) : '';
  return t(`army.problems.${reason}`, { unit });
};

export const slotAnchor = ({ parentId, rule, number }: SlotPosition): string => `slot-${parentId}-${rule.id}-${number}`;
