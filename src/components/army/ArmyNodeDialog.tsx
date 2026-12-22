/**
 * ArmyNodeDialog - changes the name of a company or unit, and the quantity of a unit.
 */
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { NodeChanges } from '../../domain/army/edit';
import type { ArmyNode } from '../../domain/army/types';

interface Props {
  node: ArmyNode;
  /** Name it has when it is not given one. */
  placeholder: string;
  onSave: (changes: NodeChanges) => void;
  onClose: () => void;
}

export default function ArmyNodeDialog({ node, placeholder, onSave, onClose }: Props) {
  const { t } = useTranslation();
  const [label, setLabel] = useState(node.label);
  const [quantity, setQuantity] = useState(String(node.quantity ?? 1));
  const isUnit = node.kind === 'unit';
  const isValid = !isUnit || Number(quantity) >= 1;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isValid) onSave({ label: label.trim(), quantity: isUnit ? Number(quantity) : undefined });
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle>{t('army.graph.edit')}</DialogTitle>
        <DialogContent>
          <Stack sx={{ mt: 1, gap: 2 }}>
            <TextField
              autoFocus
              size="small"
              label={t('army.graph.label')}
              placeholder={placeholder}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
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
