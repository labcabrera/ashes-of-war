/**
 * CompanyCard - a company type with the photograph of its main unit. Used in the catalogue and to
 * add a company to a list, whose year decides the unit and the minimum points.
 */
import { Box, Card, CardActionArea, Chip, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { allUnits } from '../../data/catalogue';
import { companySummary } from '../../domain/army/summary';
import type { CompanyType } from '../../domain/types';
import { factionFlagUrl } from '../../utils/images';
import { photoCardSx } from '../common/photoCard';
import UnitTypeIcon from '../symbols/UnitTypeIcon';
import UnitImage from '../units/UnitImage';

interface Props {
  company: CompanyType;
  year?: number;
  onClick: () => void;
}

export default function CompanyCard({ company, year, onClick }: Props) {
  const { t } = useTranslation();
  const { cover, mandatoryUnits, minimumPoints } = companySummary(company, allUnits, year);

  return (
    <Card sx={photoCardSx}>
      <CardActionArea
        onClick={onClick}
        sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
      >
        <Box sx={{ position: 'relative', overflow: 'hidden', height: 170 }}>
          {cover && <UnitImage unit={cover} sx={{ height: '100%' }} />}
          {/* Darkens the photograph towards the name, which is written over it. */}
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(13,17,21,0.1) 25%, rgba(26,28,32,0.85) 68%, #1a1c20 100%)',
            }}
          />
          <Stack direction="row" spacing={1.25} sx={{ position: 'absolute', left: 12, right: 12, bottom: 8, alignItems: 'center' }}>
            <Box sx={{ display: 'grid', placeItems: 'center', p: 0.5, borderRadius: 0.5, bgcolor: 'rgba(13,17,21,0.75)' }}>
              <UnitTypeIcon type={company.classification} size={36} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography component="h3" sx={{ fontWeight: 700, fontSize: '0.88rem', lineHeight: 1.2, overflowWrap: 'anywhere' }}>
                {company.name}
              </Typography>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                <Box component="img" src={factionFlagUrl(company.faction)} alt="" sx={{ height: 12, width: 18, objectFit: 'cover' }} />
                <Typography variant="caption">
                  {t(`factions.${company.faction}`)} · {t(`units.types.${company.classification}`)}
                </Typography>
              </Stack>
            </Box>
          </Stack>
          {company.draft && (
            <Chip
              label={t('companies.draft')}
              size="small"
              color="warning"
              variant="outlined"
              sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(13,17,21,0.8)' }}
            />
          )}
        </Box>
        <Stack spacing={1.5} sx={{ flex: 1, p: 1.5, pt: 1 }}>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
          >
            {t(`companies.catalogue.${company.id}.description`)}
          </Typography>
          <Stack direction="row" useFlexGap sx={{ gap: 0.75, flexWrap: 'wrap', mt: 'auto !important', pt: 1.5 }}>
            <Chip label={t('companies.cards.mandatory', { count: mandatoryUnits })} size="small" variant="outlined" />
            <Chip
              label={
                minimumPoints === undefined
                  ? t('companies.cards.unavailable', { year })
                  : t('companies.cards.minimumPoints', { points: minimumPoints })
              }
              size="small"
              variant="outlined"
              color={minimumPoints === undefined ? 'warning' : undefined}
            />
          </Stack>
        </Stack>
      </CardActionArea>
    </Card>
  );
}
