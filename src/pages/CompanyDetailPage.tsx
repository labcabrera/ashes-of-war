/**
 * CompanyDetailPage renders one static company template.
 */
import { Alert, Box, Button, Container, Paper, Stack, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useParams } from 'react-router-dom';
import PageLink from '../components/common/PageLink';
import { useTranslation } from 'react-i18next';
import CompanyDiagram from '../components/companies/CompanyDiagram';
import { typeDiagram } from '../components/companies/typeDiagram';
import UnitTypeIcon from '../components/symbols/UnitTypeIcon';
import UnitImage from '../components/units/UnitImage';
import ProfileHead from '../components/common/ProfileHead';
import { travellingPhotoSx } from '../components/common/photoCard';
import { allCompanies, allUnits } from '../data/catalogue';
import { companySummary } from '../domain/army/summary';
import { useCatalogueLink } from '../hooks/useCatalogueParams';

export default function CompanyDetailPage() {
  const { t } = useTranslation();
  const { companyId } = useParams();
  const catalogueLink = useCatalogueLink('/companies');
  const company = allCompanies.find((entry) => entry.id === companyId);

  if (!company) {
    return (
      <Container maxWidth="md">
        <Button component={PageLink} {...catalogueLink} startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
          {t('companies.back')}
        </Button>
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">{t('companies.notFound')}</Typography>
        </Paper>
      </Container>
    );
  }

  const { cover } = companySummary(company, allUnits);

  return (
    <Container maxWidth="xl">
      <Button component={PageLink} {...catalogueLink} startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        {t('companies.back')}
      </Button>

      <ProfileHead
        title={company.name}
        faction={company.faction}
        facts={[t(`factions.${company.faction}`), t(`units.types.${company.classification}`)]}
        photo={cover && <UnitImage unit={cover} whole sx={{ ...travellingPhotoSx, maxHeight: { xs: 220, md: 300 } }} />}
      >
        <Stack direction="row" spacing={2} sx={{ mt: 2.5 }}>
          <Box sx={{ display: 'grid', placeItems: 'center', alignSelf: 'flex-start', p: 1, flexShrink: 0, bgcolor: 'background.default' }}>
            <UnitTypeIcon type={company.classification} size={52} />
          </Box>
          <Typography color="text.secondary" sx={{ maxWidth: '65ch' }}>
            {t(`companies.catalogue.${company.id}.description`)}
          </Typography>
        </Stack>
      </ProfileHead>

      {company.draft && (
        <Alert severity="info" sx={{ mt: 2 }}>
          {t('companies.draftNotice')}
        </Alert>
      )}

      <Paper sx={{ p: 2, mt: 2 }}>
        <CompanyDiagram title={company.name} items={typeDiagram(company, t)} />
      </Paper>
    </Container>
  );
}
