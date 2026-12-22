/**
 * UnitSortControl - chooses the value and direction the catalogue is sorted by.
 */
import { IconButton, MenuItem, Stack, TextField } from '@mui/material';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import { useTranslation } from 'react-i18next';
import { UNIT_SORT_KEYS, type UnitSort, type UnitSortKey } from '../../domain/search/units';

interface Props {
  sort: UnitSort;
  onChange: (sort: UnitSort) => void;
}

export default function UnitSortControl({ sort, onChange }: Props) {
  const { t } = useTranslation();

  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
      <TextField
        select
        size="small"
        label={t('units.sort.label')}
        value={sort.key}
        // Names start at A; for values, the highest is usually what is being looked for.
        onChange={({ target }) => onChange({ key: target.value as UnitSortKey, descending: target.value !== 'name' })}
        sx={{ minWidth: 170 }}
      >
        {UNIT_SORT_KEYS.map((key) => (
          <MenuItem key={key} value={key}>
            {t(`units.sort.${key}`)}
          </MenuItem>
        ))}
      </TextField>
      <IconButton
        onClick={() => onChange({ ...sort, descending: !sort.descending })}
        aria-label={t(sort.descending ? 'units.sort.descending' : 'units.sort.ascending')}
      >
        {sort.descending ? <ArrowDownwardIcon /> : <ArrowUpwardIcon />}
      </IconButton>
    </Stack>
  );
}
