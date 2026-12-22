/**
 * ArmyNodeDialog - adds a formation, or edits a formation or unit of the hierarchy.
 */
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField } from '@mui/material';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { allCompanies, companiesById, unitsById } from '../../data/catalogue';
import { companyOf, companySlots, unitFitsSlot } from '../../domain/army/company';
import type { Army, ArmyNode, FormationKind } from '../../domain/army/types';

export interface NodeValues {
  kind: FormationKind;
  label: string;
  quantity?: number;
  slotId?: string;
  companyTypeId?: string;
}

interface Props {
  army: Army;
  /** The element to edit, or none to add a formation. */
  node?: ArmyNode;
  onSave: (values: NodeValues) => void;
  onClose: () => void;
}

const formationKinds: FormationKind[] = ['company', 'platoon', 'section'];

export default function ArmyNodeDialog({ army, node, onSave, onClose }: Props) {
  const { t } = useTranslation();
  const [label, setLabel] = useState(node?.label ?? '');
  const [kind, setKind] = useState<FormationKind>(
    node && node.kind !== 'army' && node.kind !== 'unit' ? node.kind : 'company',
  );
  const [quantity, setQuantity] = useState(String(node?.quantity ?? 1));
  const [companyTypeId, setCompanyTypeId] = useState(node?.companyTypeId ?? '');

  const isUnit = node?.kind === 'unit';
  const isCompany = !isUnit && kind === 'company';
  const companyTypes = allCompanies.filter(({ faction }) => !army.faction || faction === army.faction);
  const unit = unitsById.get(node?.unitId ?? '');
  const companyType = companiesById.get((isUnit && companyOf(army, node.id)?.companyTypeId) || '');
  const slots = unit && companyType ? companySlots(companyType.rules).filter((slot) => unitFitsSlot(unit, slot)) : [];
  const [slotId, setSlotId] = useState(node?.slotId ?? '');
  const typeName = companyTypes.find(({ id }) => id === companyTypeId)?.name;
  // A company of a known type does not need a name of its own.
  const finalLabel = label.trim() || (isCompany && typeName) || '';
  const isValid = finalLabel !== '' && (!isUnit || Number(quantity) >= 1);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!isValid) return;
    onSave({
      kind,
      label: finalLabel,
      quantity: isUnit ? Number(quantity) : undefined,
      slotId: slotId || undefined,
      companyTypeId: (isCompany && companyTypeId) || undefined,
    });
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle>{t(node ? 'army.graph.edit' : 'army.graph.addFormation')}</DialogTitle>
        <DialogContent>
          <Stack sx={{ mt: 1, gap: 2 }}>
            {!node && (
              <TextField
                select
                size="small"
                label={t('army.graph.formationType')}
                value={kind}
                onChange={(event) => setKind(event.target.value as FormationKind)}
              >
                {formationKinds.map((option) => (
                  <MenuItem key={option} value={option}>
                    {t(`army.graph.kinds.${option}`)}
                  </MenuItem>
                ))}
              </TextField>
            )}
            {isCompany && companyTypes.length > 0 && (
              <TextField
                select
                size="small"
                label={t('army.company.type')}
                value={typeName ? companyTypeId : ''}
                onChange={(event) => setCompanyTypeId(event.target.value)}
                slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
              >
                <MenuItem value="">{t('army.company.noType')}</MenuItem>
                {companyTypes.map(({ id, name }) => (
                  <MenuItem key={id} value={id}>
                    {name}
                  </MenuItem>
                ))}
              </TextField>
            )}
            <TextField
              autoFocus
              size="small"
              label={t('army.graph.label')}
              placeholder={isCompany ? typeName : undefined}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
            />
            {isUnit && (
              <TextField
                size="small"
                type="number"
                label={t('army.graph.quantity')}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                slotProps={{ htmlInput: { min: 1 } }}
              />
            )}
            {companyType && (
              <TextField
                select
                size="small"
                label={t('army.company.slot')}
                value={slots.some(({ id }) => id === slotId) ? slotId : ''}
                onChange={(event) => setSlotId(event.target.value)}
                slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
              >
                <MenuItem value="">{t('army.company.noSlot')}</MenuItem>
                {slots.map(({ id }) => (
                  <MenuItem key={id} value={id}>
                    {t(`companies.catalogue.${companyType.id}.slots.${id}`)}
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="contained" disabled={!isValid}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
