/**
 * AddCompanyDialog - chooses the type of a new company, or a free one.
 */
import {
  Box, Button, Card, CardActionArea, Dialog, DialogActions, DialogContent, DialogTitle, Typography,
} from '@mui/material';
import DashboardCustomizeIcon from '@mui/icons-material/DashboardCustomize';
import { useTranslation } from 'react-i18next';
import { allCompanies } from '../../data/catalogue';
import type { Army } from '../../domain/army/types';
import { photoCardSx } from '../common/photoCard';
import CompanyCard from '../companies/CompanyCard';

interface Props {
  army: Army;
  onAdd: (companyTypeId?: string) => void;
  onClose: () => void;
}

export default function AddCompanyDialog({ army, onAdd, onClose }: Props) {
  const { t } = useTranslation();
  const types = allCompanies.filter(({ faction }) => !army.faction || faction === army.faction);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        {t('army.company.add')}
        <Typography variant="body2" color="text.secondary">
          {[army.faction && t(`factions.${army.faction}`), army.year].filter(Boolean).join(' · ')}
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Box
          sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: 2, pt: 0.5 }}
        >
          {types.map((company) => (
            <CompanyCard key={company.id} company={company} year={army.year} onClick={() => onAdd(company.id)} />
          ))}
          <Card sx={{ ...photoCardSx, border: '1px dashed', borderColor: 'primary.light', bgcolor: 'transparent' }}>
            <CardActionArea
              onClick={() => onAdd()}
              sx={{ height: '100%', p: 2, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 1, textAlign: 'center' }}
            >
              <DashboardCustomizeIcon color="secondary" sx={{ fontSize: 44 }} />
              <Typography component="h3" sx={{ fontWeight: 700 }}>
                {t('army.company.free')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('army.company.freeDescription')}
              </Typography>
            </CardActionArea>
          </Card>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
      </DialogActions>
    </Dialog>
  );
}
