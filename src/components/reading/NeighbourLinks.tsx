/**
 * NeighbourLinks - links to the previous and the next text, at the end of each one.
 */
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Box, Button, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { neighbours, type TextEntry } from '../../utils/content';
import PageLink from '../common/PageLink';

interface Props {
  entries: TextEntry[];
  base: string;
  current: string;
}

export default function NeighbourLinks({ entries, base, current }: Props) {
  const { t } = useTranslation();
  const { previous, next } = neighbours(entries, current);
  const link = (entry: TextEntry, isNext: boolean) => (
    <Button
      component={PageLink}
      to={`${base}/${entry.path}`}
      rel={isNext ? 'next' : 'prev'}
      variant="outlined"
      color="inherit"
      startIcon={isNext ? undefined : <ArrowBackIcon />}
      endIcon={isNext ? <ArrowForwardIcon /> : undefined}
      sx={{
        gridColumn: { sm: isNext ? 2 : 1 },
        justifyContent: isNext ? 'flex-end' : 'flex-start',
        textAlign: isNext ? 'right' : 'left',
        // Opaque, so that the lines of the map do not mix with the text.
        bgcolor: 'background.paper',
        '&:hover': { bgcolor: 'background.default' },
        px: 2,
        py: 1.25,
      }}
    >
      <Box component="span">
        <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block' }}>
          {t(isNext ? 'reading.next' : 'reading.previous')}
        </Typography>{' '}
        {t(entry.titleKey)}
      </Box>
    </Button>
  );
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5, mt: 2 }}>
      {previous && link(previous, false)}
      {next && link(next, true)}
    </Box>
  );
}
