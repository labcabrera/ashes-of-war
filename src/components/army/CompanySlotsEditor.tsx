/**
 * CompanySlotsEditor - the structure of a company of a list, where its slots are filled.
 */
import { IconButton, Tooltip } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { unitsById } from '../../data/catalogue';
import { companyStructure, type GroupPosition, type SlotPosition, type StructureItem } from '../../domain/army/company';
import { branch } from '../../domain/army/edit';
import { unitFitsSlot } from '../../domain/army/slots';
import type { Army } from '../../domain/army/types';
import type { CompanyType } from '../../domain/types';
import ConfirmDialog from '../common/ConfirmDialog';
import CompanyDiagram, { type DiagramItem } from '../companies/CompanyDiagram';
import { slotSymbol, symbolName } from '../companies/typeDiagram';
import { positionName, problemText, slotAnchor, slotName, unitName } from './companyText';
import UnitPickerDialog from './UnitPickerDialog';

interface Props {
  army: Army;
  companyId: string;
  type: CompanyType;
  name: string;
  onAddGroup: (parentId: string, slotId: string) => void;
  onFill: (slot: { parentId: string; slotId: string; replacedId?: string }, unitId: string) => void;
  onDelete: (nodeId: string) => void;
}

export default function CompanySlotsEditor({ army, companyId, type, name, onAddGroup, onFill, onDelete }: Props) {
  const { t } = useTranslation();
  const [filling, setFilling] = useState<SlotPosition | null>(null);
  const [removing, setRemoving] = useState<GroupPosition | null>(null);

  const removeButton = (label: string, onClick: () => void) => (
    <Tooltip title={t('common.remove')}>
      <IconButton size="small" onClick={onClick} aria-label={`${t('common.remove')}: ${label}`}>
        <CloseIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  );

  function removeGroup(group: GroupPosition) {
    const hasUnits = branch(army.nodes, group.node.id).some(({ kind }) => kind === 'unit');
    if (hasUnits) setRemoving(group);
    else onDelete(group.node.id);
  }

  function slotBox(position: SlotPosition): DiagramItem {
    const { rule, parentId, number, mandatory, node, misfit } = position;
    const unit = unitsById.get(node?.unitId ?? '');
    const symbol = unit ? (unit.roles?.[0] ?? unit.type) : slotSymbol(rule.accepts);
    const title = node ? unitName(node, t) : positionName(type.id, position, t);
    const reason = misfit ?? (mandatory && !node ? 'missing' : undefined);
    return {
      key: node?.id ?? `${parentId}-${rule.id}-${number}`,
      anchor: slotAnchor(position),
      title,
      symbol,
      symbolLabel: symbol && symbolName(symbol, t),
      mandatory,
      details: node
        ? [slotName(type.id, rule.id, t), unit && `${unit.cost} ${t('units.sidebar.costUnit')}`].filter(Boolean).join(' · ')
        : t('army.company.choose'),
      problem: reason && {
        severity: reason === 'missing' ? 'error' : 'warning',
        text: problemText({ position, path: [], reason }, t),
      },
      onClick: () => setFilling(position),
      actions: node && removeButton(title, () => onDelete(node.id)),
    };
  }

  const toBoxes = (items: StructureItem[]): DiagramItem[] =>
    items.map((item) => {
      if (item.kind === 'slot') return slotBox(item);
      if (item.kind === 'vacancy') {
        return {
          key: `${item.parentId}-${item.rule.id}-add`,
          title: t('army.company.addGroup', { name: slotName(type.id, item.rule.id, t) }),
          mandatory: false,
          onClick: () => onAddGroup(item.parentId, item.rule.id),
          children: [],
        };
      }
      const title = positionName(type.id, item, t);
      return {
        key: item.node.id,
        title,
        mandatory: item.mandatory,
        actions: item.removable && removeButton(title, () => removeGroup(item)),
        children: toBoxes(item.children),
      };
    });

  return (
    <>
      <CompanyDiagram title={name} items={toBoxes(companyStructure(army, companyId, type, unitsById))} />

      {filling && (
        <UnitPickerDialog
          army={army}
          title={slotName(type.id, filling.rule.id, t)}
          fits={(unit) => unitFitsSlot(unit, filling.rule, type.faction)}
          countOf={(unitId) => (filling.node?.unitId === unitId ? 1 : 0)}
          onPick={(unitId) => {
            onFill({ parentId: filling.parentId, slotId: filling.rule.id, replacedId: filling.node?.id }, unitId);
            setFilling(null);
          }}
          onClose={() => setFilling(null)}
        />
      )}
      {removing && (
        <ConfirmDialog
          title={t('army.graph.deleteTitle')}
          text={t('army.company.removeGroupPrompt', { name: positionName(type.id, removing, t) })}
          confirmLabel={t('common.delete')}
          onConfirm={() => onDelete(removing.node.id)}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}
