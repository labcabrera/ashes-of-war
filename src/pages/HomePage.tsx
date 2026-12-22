/**
 * HomePage - cover of the application: what the game is and where to start.
 */
import { Box, Button, Card, CardActionArea, Container, Paper, Stack, Typography } from '@mui/material';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import GroupsIcon from '@mui/icons-material/Groups';
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech';
import ShieldIcon from '@mui/icons-material/Shield';
import TableRowsIcon from '@mui/icons-material/TableRows';
import type { SvgIconComponent } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import MapArrows from '../components/common/MapArrows';
import PageLink from '../components/common/PageLink';
import { photoCardSx } from '../components/common/photoCard';
import TravellingPhoto from '../components/common/TravellingPhoto';
import UnitImage from '../components/units/UnitImage';
import { unitsById } from '../data/catalogue';
import { unitImageUrl } from '../utils/images';

const FEATURE_ICONS: SvgIconComponent[] = [ShieldIcon, TableRowsIcon, GroupsIcon];
const SHOWN_UNITS = ['german-panther-g', 'soviet-union-t-34-85', 'german-tiger-i', 'soviet-union-is-2']
  .map((id) => unitsById.get(id))
  .filter((unit) => unit !== undefined);

function Cover() {
  const { t } = useTranslation();
  return (
    <Box
      sx={{
        // The page has a margin, which the cover does not.
        mx: { xs: -1.25, sm: -2 },
        mt: { xs: -1.25, sm: -2 },
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 5fr) minmax(0, 6fr)' },
        minHeight: { md: 'min(640px, calc(100vh - 120px))' },
        borderBottom: 1,
        borderColor: 'divider',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          order: { md: 1 },
          height: { xs: 250, sm: 340, md: 'auto' },
          minHeight: 0,
          position: 'relative',
          overflow: 'hidden',
          clipPath: { md: 'polygon(14% 0, 100% 0, 100% 100%, 0 100%)' },
        }}
      >
        <Box
          component="img"
          src={unitImageUrl('german', 'german-mg42-team')}
          alt=""
          sx={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '62% 40%',
            filter: 'sepia(0.35) contrast(1.05)',
            animation: 'settle 4s ease-out backwards',
          }}
        />
      </Box>
      <Box sx={{ alignSelf: 'center', px: { xs: 2, sm: 4, lg: 7 }, py: { xs: 3, md: 5 } }}>
        <MapArrows sx={{ width: { xs: 230, md: '88%' }, maxWidth: 420, mb: { xs: 2, md: 4 } }} />
        <Typography variant="h1" sx={{ fontSize: 'clamp(3.75rem, 8vw, 6.75rem)', lineHeight: 0.9 }}>
          {t('home.title')}
        </Typography>
        <Typography sx={{ fontSize: '1.25rem', maxWidth: '36ch', my: 2.5 }}>{t('home.hero.lead')}</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <Button component={PageLink} to="/rules/introduction" variant="contained" size="large" startIcon={<AutoStoriesIcon />}>
            {t('home.hero.primaryAction')}
          </Button>
          <Button component={PageLink} to="/units" variant="outlined" size="large" startIcon={<MilitaryTechIcon />}>
            {t('home.hero.secondaryAction')}
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}

export default function HomePage() {
  const { t } = useTranslation();

  return (
    <>
      <Cover />
      <Container maxWidth="lg" disableGutters sx={{ py: { xs: 4, md: 7 }, display: 'grid', gap: { xs: 5, md: 8 } }}>
        <Box
          sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 2 }}
        >
          {SHOWN_UNITS.map((unit, index) => {
            const address = `/units/${encodeURIComponent(unit.id)}`;
            return (
              <TravellingPhoto key={unit.id} to={address} index={index}>
                <Card sx={photoCardSx}>
                  <CardActionArea component={PageLink} to={address}>
                    <Box sx={{ overflow: 'hidden' }}>
                      <UnitImage unit={unit} sx={{ height: 170 }} />
                    </Box>
                    <Box sx={{ p: 1.5 }}>
                      <Typography variant="h5" component="h2">{unit.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {t(`factions.${unit.faction}`)} · {t(`units.types.${unit.type}`)}
                      </Typography>
                    </Box>
                  </CardActionArea>
                </Card>
              </TravellingPhoto>
            );
          })}
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: { xs: 3, md: 5 } }}>
          {FEATURE_ICONS.map((Icon, index) => (
            <Box key={index} sx={{ borderTop: 3, borderColor: 'secondary.main', pt: 2 }}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 1 }}>
                <Icon sx={{ color: 'secondary.main', fontSize: 30 }} />
                <Typography variant="h2">{t(`home.features.${index}.title`)}</Typography>
              </Stack>
              <Typography color="text.secondary">{t(`home.features.${index}.text`)}</Typography>
            </Box>
          ))}
        </Box>

        <Paper sx={{ p: { xs: 2.5, md: 4 }, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '1fr 1fr' }, gap: { xs: 4, md: 6 } }}>
          <Box>
            <Typography variant="h2" sx={{ mb: 1.5 }}>{t('home.next.title')}</Typography>
            <Typography color="text.secondary" sx={{ mb: 2.5 }}>{t('home.next.text')}</Typography>
            <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1.5 }}>
              <Button component={PageLink} to="/army-builder" variant="contained">{t('home.next.armyBuilder')}</Button>
              <Button component={PageLink} to="/wiki" variant="outlined">{t('home.next.wiki')}</Button>
            </Stack>
          </Box>
          <Box>
            <Typography variant="h2" sx={{ mb: 1.5 }}>{t('home.indie.title')}</Typography>
            <Typography color="text.secondary">{t('home.indie.text')}</Typography>
          </Box>
        </Paper>
      </Container>
    </>
  );
}
