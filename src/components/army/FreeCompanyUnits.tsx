/**
 * FreeCompanyUnits - the units of a company without structure, which is also a whole free list.
 */
import { Box, Button, IconButton, List, ListItem, Stack, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import RemoveIcon from '@mui/icons-material/Remove';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { unitsById } from '../../data/catalogue';
import type { NodeChanges } from '../../domain/army/edit';
import type { Army, ArmyNode } from '../../domain/army/types';
import type { Unit } from '../../domain/types';
import { factionFlagUrl, unitImageUrl } from '../../utils/images';
import ArmyNodeDialog from './ArmyNodeDialog';
import { unitName } from './companyText';
import UnitPickerDialog from './UnitPickerDialog';

interface Props {
  army: Army;
  companyId: string;
  onAddUnit: (unitId: string) => void;
  onUpdate: (nodeId: string, changes: NodeChanges) => void;
  onDelete: (nodeId: string) => void;
}

function UnitThumbnail({ unit }: { unit: Unit }) {
  const flagUrl = factionFlagUrl(unit.faction);
  const [image, setImage] = useState(unit.imageUrl ?? unitImageUrl(unit.faction, unit.id));
  return (
    <Box
      component="img"
      src={image}
      alt=""
      onError={() => setImage(flagUrl)}
      sx={{ width: 56, height: 40, objectFit: image === flagUrl ? 'contain' : 'cover', borderRadius: 0.75, flexShrink: 0 }}
    />
  );
}

export default function FreeCompanyUnits({ army, companyId, onAddUnit, onUpdate, onDelete }: Props) {
  const { t } = useTranslation();
  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<ArmyNode | null>(null);
  const nodes = army.nodes.filter(({ parentId }) => parentId === companyId);

  return (
    <Box>
      {nodes.length === 0 && <Typography color="text.secondary">{t('army.units.none')}</Typography>}
      <List disablePadding>
        {nodes.map((node) => {
          const unit = unitsById.get(node.unitId ?? '');
          const quantity = node.quantity ?? 1;
          const name = unitName(node, t);
          const details = [
            unit && name !== unit.name && unit.name,
            unit && t(`units.types.${unit.type}`),
            unit && `${unit.cost * quantity} ${t('army.budget.points')}`,
          ].filter(Boolean).join(' · ');
          return (
            <ListItem key={node.id} disableGutters divider sx={{ gap: 1, flexWrap: 'wrap' }}>
              {unit && <UnitThumbnail unit={unit} />}
              <Box sx={{ flex: '1 1 160px', minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{name}</Typography>
                <Typography variant="caption" color="text.secondary">{details}</Typography>
              </Box>
              <Stack direction="row" sx={{ alignItems: 'center' }}>
                <IconButton
                  size="small"
                  disabled={quantity <= 1}
                  aria-label={t('army.units.fewer', { name })}
                  onClick={() => onUpdate(node.id, { label: node.label, quantity: quantity - 1 })}
                >
                  <RemoveIcon fontSize="small" />
                </IconButton>
                <Typography variant="body2" sx={{ minWidth: 28, textAlign: 'center' }}>×{quantity}</Typography>
                <IconButton
                  size="small"
                  aria-label={t('army.units.more', { name })}
                  onClick={() => onUpdate(node.id, { label: node.label, quantity: quantity + 1 })}
                >
                  <AddIcon fontSize="small" />
                </IconButton>
                <Tooltip title={t('army.graph.edit')}>
                  <IconButton size="small" aria-label={`${t('army.graph.edit')}: ${name}`} onClick={() => setEditing(node)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title={t('common.remove')}>
                  <IconButton size="small" aria-label={`${t('common.remove')}: ${name}`} onClick={() => onDelete(node.id)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            </ListItem>
          );
        })}
      </List>
      <Button startIcon={<AddIcon />} onClick={() => setIsAdding(true)} sx={{ mt: 1 }}>
        {t('army.units.selectTitle')}
      </Button>

      {isAdding && (
        <UnitPickerDialog
          army={army}
          title={t('army.units.selectTitle')}
          countOf={(unitId) =>
            nodes.filter((node) => node.unitId === unitId).reduce((sum, { quantity = 1 }) => sum + quantity, 0)
          }
          onPick={onAddUnit}
          onClose={() => setIsAdding(false)}
        />
      )}
      {editing && (
        <ArmyNodeDialog
          node={editing}
          placeholder={unitName({ ...editing, label: '' }, t)}
          onClose={() => setEditing(null)}
          onSave={(changes) => {
            onUpdate(editing.id, changes);
            setEditing(null);
          }}
        />
      )}
    </Box>
  );
}
