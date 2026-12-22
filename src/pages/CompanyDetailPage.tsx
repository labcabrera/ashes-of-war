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
import { travellingPhotoSx } from '../components/common/photoCard';
import { allCompanies, allUnits } from '../data/catalogue';
import { companySummary } from '../domain/army/summary';
import { useCatalogueLink } from '../hooks/useCatalogueParams';
import { factionFlagUrl } from '../utils/images';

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

      <Paper sx={{ mb: 2, overflow: 'hidden', display: { md: 'grid' }, gridTemplateColumns: 'minmax(0, 1fr) 420px' }}>
        <Box sx={{ p: { xs: 2, md: 3 } }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Box sx={{ display: 'grid', p: 1, flexShrink: 0, bgcolor: 'background.default' }}>
              <UnitTypeIcon type={company.classification} size={56} />
            </Box>
            <Typography variant="h1" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              {company.name}
            </Typography>
          </Stack>
          <Stack direction="row" useFlexGap sx={{ mt: 2, alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Box component="img" src={factionFlagUrl(company.faction)} alt="" sx={{ height: 20, width: 30, objectFit: 'cover' }} />
            <Typography>
              {t(`factions.${company.faction}`)} · {t(`units.types.${company.classification}`)}
            </Typography>
          </Stack>
          <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: '70ch' }}>
            {t(`companies.catalogue.${company.id}.description`)}
          </Typography>
        </Box>
        {cover && <UnitImage unit={cover} sx={{ height: { xs: 200, md: '100%' }, maxHeight: 280, ...travellingPhotoSx }} />}
      </Paper>

      {company.draft && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {t('companies.draftNotice')}
        </Alert>
      )}

      <Paper sx={{ p: 2 }}>
        <CompanyDiagram title={company.name} items={typeDiagram(company, t)} />
      </Paper>
    </Container>
  );
}
