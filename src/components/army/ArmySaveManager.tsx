/**
 * ArmySaveManager - the saved lists: create, open, duplicate and delete.
 */
import {
  Box,
  Button,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Tooltip,
  Typography,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/Delete';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Army } from '../../domain/army/types';
import ConfirmDialog from '../common/ConfirmDialog';

interface Props {
  armies: Army[];
  selectedId?: string;
  onSelect: (army: Army) => void;
  onCreate: () => void;
  onDuplicate: (army: Army) => void;
  onDelete: (id: string) => void;
}

export default function ArmySaveManager({ armies, selectedId, onSelect, onCreate, onDuplicate, onDelete }: Props) {
  const { t } = useTranslation();
  const [armyToDelete, setArmyToDelete] = useState<Army | null>(null);

  return (
    <Box>
      <Typography variant="h5" component="h2" gutterBottom>
        {t('army.save.title')}
      </Typography>
      <Button variant="contained" fullWidth onClick={onCreate} sx={{ mb: 1 }}>
        {t('army.save.new')}
      </Button>
      <List dense>
        {armies.map((army) => (
          <ListItem
            key={army.id}
            disablePadding
            secondaryAction={
              <>
                <Tooltip title={t('army.save.duplicate')}>
                  <IconButton
                    size="small"
                    onClick={() => onDuplicate(army)}
                    aria-label={`${t('army.save.duplicate')}: ${army.name}`}
                  >
                    <ContentCopyIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title={t('common.delete')}>
                  <IconButton
                    size="small"
                    edge="end"
                    onClick={() => setArmyToDelete(army)}
                    aria-label={`${t('common.delete')}: ${army.name}`}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </>
            }
            sx={{ '& .MuiListItemButton-root': { pr: 10 } }}
          >
            <ListItemButton selected={army.id === selectedId} onClick={() => onSelect(army)}>
              <ListItemText
                primary={army.name}
                secondary={[army.player, t(`army.mode.${army.mode}`), `${army.pointBudget} ${t('army.budget.points')}`, army.year].filter(Boolean).join(' · ')}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      {armyToDelete && (
        <ConfirmDialog
          title={t('army.save.deleteTitle')}
          text={t('army.save.deletePrompt', { name: armyToDelete.name })}
          confirmLabel={t('common.delete')}
          onConfirm={() => onDelete(armyToDelete.id)}
          onClose={() => setArmyToDelete(null)}
        />
      )}
    </Box>
  );
}
