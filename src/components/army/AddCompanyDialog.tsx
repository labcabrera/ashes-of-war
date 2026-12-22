/**
 * AddCompanyDialog - chooses the type of a new company, or a free one.
 */
import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, List, ListItemButton, ListItemText } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { allCompanies } from '../../data/catalogue';
import type { FactionId } from '../../domain/types';
import NatoSymbol from '../symbols/NatoSymbol';

interface Props {
  faction?: FactionId;
  onAdd: (companyTypeId?: string) => void;
  onClose: () => void;
}

export default function AddCompanyDialog({ faction, onAdd, onClose }: Props) {
  const { t } = useTranslation();
  const types = allCompanies.filter((company) => !faction || company.faction === faction);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{t('army.company.add')}</DialogTitle>
      <DialogContent>
        <List disablePadding>
          {types.map(({ id, name, classification, draft }) => (
            <ListItemButton key={id} divider onClick={() => onAdd(id)} sx={{ gap: 2 }}>
              <NatoSymbol symbol={classification} />
              <ListItemText primary={name} secondary={t(`companies.catalogue.${id}.description`)} />
              {draft && <Chip size="small" color="warning" variant="outlined" label={t('companies.draft')} />}
            </ListItemButton>
          ))}
          <ListItemButton onClick={() => onAdd()}>
            <ListItemText primary={t('army.company.free')} secondary={t('army.company.freeDescription')} />
          </ListItemButton>
        </List>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
      </DialogActions>
    </Dialog>
  );
}
