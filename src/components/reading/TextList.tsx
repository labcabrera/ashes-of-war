/**
 * TextList - chapters of the rules or articles of the wiki, with the current one marked.
 */
import { List, ListItem, ListItemButton, ListItemText } from '@mui/material';
import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useCurrentInView } from '../../hooks/useCurrentInView';
import type { TextEntry } from '../../utils/content';
import PageLink from '../common/PageLink';

interface Props {
  entries: TextEntry[];
  /** Address of the section of the application, before the path of each text. */
  base: string;
  current: string;
  label: string;
  onChoose?: (event: MouseEvent) => void;
}

export default function TextList({ entries, base, current, label, onChoose }: Props) {
  const { t } = useTranslation();
  const ref = useCurrentInView(current);
  return (
    <List component="nav" ref={ref} aria-label={label} dense sx={{ py: 0.5, overflowY: 'auto', minHeight: 0 }}>
      {entries.map(({ path, titleKey, depth }) => (
        <ListItem key={path} component="div" disablePadding>
          <ListItemButton
            component={PageLink}
            to={`${base}/${path}`}
            selected={path === current}
            aria-current={path === current ? 'page' : undefined}
            onClick={onChoose}
            sx={{ minHeight: { xs: 44, lg: depth === 0 ? 40 : 34 }, pl: 2 + depth * 2.5, pr: 1.5 }}
          >
            <ListItemText
              primary={t(titleKey)}
              slotProps={{
                primary: {
                  variant: depth === 0 ? 'body1' : 'body2',
                  sx: { fontWeight: path === current ? 700 : depth === 0 ? 600 : 400 },
                },
              }}
            />
          </ListItemButton>
        </ListItem>
      ))}
    </List>
  );
}
