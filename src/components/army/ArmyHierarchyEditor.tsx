/**
 * ArmyHierarchyEditor renders and edits an army organizational hierarchy as a single tree.
 */
import { ReactNode, useState } from 'react';
import { Box, Chip, IconButton, List, ListItemButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import GroupsIcon from '@mui/icons-material/Groups';
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech';
import ShieldIcon from '@mui/icons-material/Shield';
import { useTranslation } from 'react-i18next';
import ArmyNodeDialog, { type NodeValues } from './ArmyNodeDialog';
import CompanySlots from './CompanySlots';
import UnitPickerDialog from './UnitPickerDialog';
import ConfirmDialog from '../common/ConfirmDialog';
import { companiesById, unitsById } from '../../data/catalogue';
import { companyOf, companySlots } from '../../domain/army/company';
import type { Army, ArmyNode, ArmyNodeKind } from '../../domain/army/types';
import type { Unit } from '../../domain/types';
import { factionFlagUrl, unitImageUrl } from '../../utils/images';

interface Props {
  army: Army;
  onEditSettings: () => void;
  onAddFormation: (parentId: string, values: NodeValues) => void;
  onAddUnit: (parentId: string, unitId: string) => void;
  onUpdateNode: (nodeId: string, values: NodeValues) => void;
  onDeleteNode: (nodeId: string) => void;
}

const kindIcons: Record<ArmyNodeKind, ReactNode> = {
  army: <AccountTreeIcon fontSize="small" />,
  company: <GroupsIcon fontSize="small" />,
  platoon: <MilitaryTechIcon fontSize="small" />,
  section: <ShieldIcon fontSize="small" />,
  unit: <ShieldIcon fontSize="small" />,
};

function buildChildrenByParent(nodes: ArmyNode[]) {
  const children = new Map<string | null, ArmyNode[]>();
  nodes.forEach((node) => {
    const siblings = children.get(node.parentId) ?? [];
    siblings.push(node);
    children.set(node.parentId, siblings);
  });
  return children;
}

function UnitTreeImage({ unit }: { unit: Unit }) {
  const flagUrl = factionFlagUrl(unit.faction);
  const [image, setImage] = useState(unit.imageUrl ?? unitImageUrl(unit.faction, unit.id));

  return (
    <Box
      component="img"
      src={image}
      alt=""
      aria-hidden="true"
      onError={() => setImage(flagUrl)}
      sx={{
        width: 56,
        height: 40,
        objectFit: image === flagUrl ? 'contain' : 'cover',
        borderRadius: 0.75,
        bgcolor: 'background.default',
        border: '1px solid',
        borderColor: 'divider',
        flexShrink: 0,
      }}
    />
  );
}

export default function ArmyHierarchyEditor({
  army,
  onEditSettings,
  onAddFormation,
  onAddUnit,
  onUpdateNode,
  onDeleteNode,
}: Props) {
  const { t } = useTranslation();
  const [addingFormationTo, setAddingFormationTo] = useState<string | null>(null);
  const [addingUnitsTo, setAddingUnitsTo] = useState<string | null>(null);
  const [nodeToEdit, setNodeToEdit] = useState<ArmyNode | null>(null);
  const [nodeToDelete, setNodeToDelete] = useState<ArmyNode | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const childrenByParent = buildChildrenByParent(army.nodes);
  const root = army.nodes.find((node) => node.kind === 'army');

  /** Name of the slot a unit fills, or a notice when its company has a type and it fills none. */
  function slotLabel(node: ArmyNode): string | undefined {
    const type = node.kind === 'unit' ? companiesById.get(companyOf(army, node.id)?.companyTypeId ?? '') : undefined;
    if (!type) return undefined;
    const slot = companySlots(type.rules).find(({ id }) => id === node.slotId);
    return slot ? t(`companies.catalogue.${type.id}.slots.${slot.id}`) : t('army.company.noSlot');
  }

  const renderTreeNode = (node: ArmyNode, depth = 0): ReactNode => {
    const children = childrenByParent.get(node.id) ?? [];
    const unit = unitsById.get(node.unitId ?? '');
    const title = node.label || unit?.name || t('army.graph.unknownUnit');
    const points = unit ? unit.cost * (node.quantity ?? 1) : null;
    const slot = slotLabel(node);
    const isSelected = node.id === selectedId;
    const canHaveUnits = node.kind !== 'unit';
    const canAddFormation = node.kind === 'army';
    const isRoot = node.kind === 'army';

    return (
      <Box key={node.id}>
        <ListItemButton
          selected={isSelected}
          onClick={() => setSelectedId(node.id)}
          sx={{
            pl: 1 + depth * 2,
            pr: 1,
            py: 0.75,
            borderRadius: 0.75,
            alignItems: 'flex-start',
          }}
        >
          <Stack direction="row" spacing={1} sx={{ minWidth: 0, width: '100%', alignItems: 'center' }}>
            {unit ? (
              <UnitTreeImage unit={unit} />
            ) : (
              <Box color="primary.main" sx={{ mt: 0.2 }}>
                {kindIcons[node.kind]}
              </Box>
            )}
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: isSelected ? 700 : 500 }}>
                {title}
              </Typography>
              <Stack direction="row" spacing={0.75} sx={{ mt: 0.35, flexWrap: 'wrap', rowGap: 0.5 }}>
                <Chip size="small" label={t(`army.graph.kinds.${node.kind}`)} />
                {node.quantity && node.quantity > 1 && <Chip size="small" label={`x${node.quantity}`} />}
                {points !== null && <Chip size="small" label={`${points} ${t('army.budget.points')}`} />}
                {slot && <Chip size="small" variant="outlined" label={slot} />}
              </Stack>
            </Box>
            <Stack direction="row" spacing={0.5} onClick={(event) => event.stopPropagation()}>
              {canHaveUnits && (
                <Tooltip title={t('army.units.add')}>
                  <IconButton size="small" onClick={() => setAddingUnitsTo(node.id)} aria-label={t('army.units.add')}>
                    <ShieldIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
              {canAddFormation && (
                <Tooltip title={t('army.graph.addFormation')}>
                  <IconButton size="small" onClick={() => setAddingFormationTo(node.id)} aria-label={t('army.graph.addFormation')}>
                    <AddIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title={t('army.graph.edit')}>
                <IconButton size="small" onClick={() => (isRoot ? onEditSettings() : setNodeToEdit(node))} aria-label={t('army.graph.edit')}>
                  <EditIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              {!isRoot && (
                <Tooltip title={t('common.delete')}>
                  <IconButton size="small" color="error" onClick={() => setNodeToDelete(node)} aria-label={t('common.delete')}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
          </Stack>
        </ListItemButton>
        {node.kind === 'company' && (
          <Box sx={{ pl: 5.5 + depth * 2, pr: 1, pb: 0.75 }}>
            <CompanySlots army={army} company={node} />
          </Box>
        )}
        {children.map((child) => renderTreeNode(child, depth + 1))}
      </Box>
    );
  };

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        {t('army.graph.title')}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {t('army.graph.instructions')}
      </Typography>

      <Paper variant="outlined" sx={{ p: 1, maxHeight: { md: 720 }, overflow: 'auto' }}>
        <Typography variant="overline" color="text.secondary" sx={{ px: 1 }}>
          {t('army.graph.navigation')}
        </Typography>
        <List dense disablePadding>
          {root ? renderTreeNode(root) : null}
        </List>
      </Paper>

      {(addingFormationTo || nodeToEdit) && (
        <ArmyNodeDialog
          army={army}
          node={nodeToEdit ?? undefined}
          onClose={() => {
            setAddingFormationTo(null);
            setNodeToEdit(null);
          }}
          onSave={(values) => {
            if (nodeToEdit) onUpdateNode(nodeToEdit.id, values);
            else if (addingFormationTo) onAddFormation(addingFormationTo, values);
            setAddingFormationTo(null);
            setNodeToEdit(null);
          }}
        />
      )}

      {addingUnitsTo && (
        <UnitPickerDialog
          army={army}
          parentId={addingUnitsTo}
          onAdd={(unitId) => onAddUnit(addingUnitsTo, unitId)}
          onClose={() => setAddingUnitsTo(null)}
        />
      )}

      {nodeToDelete && (
        <ConfirmDialog
          title={t('army.graph.deleteTitle')}
          text={t('army.graph.deletePrompt')}
          confirmLabel={t('common.delete')}
          onConfirm={() => onDeleteNode(nodeToDelete.id)}
          onClose={() => setNodeToDelete(null)}
        />
      )}
    </Box>
  );
}
