/**
 * SectionList - sections of the text on the page, with the one being read marked.
 */
import { List, ListItem, ListItemButton, ListItemText } from '@mui/material';
import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useCurrentInView } from '../../hooks/useCurrentInView';
import type { TextSection } from '../../utils/asciidoc';

interface Props {
  sections: TextSection[];
  current?: string;
  /** Language of the text. */
  language: string;
  onChoose?: (event: MouseEvent, hash: string) => void;
}

export default function SectionList({ sections, current, language, onChoose }: Props) {
  const { t } = useTranslation();
  const ref = useCurrentInView(current);
  return (
    <List component="nav" ref={ref} aria-label={t('reading.sections')} dense sx={{ py: 0.5, overflowY: 'auto', minHeight: 0 }}>
      {sections.map(({ id, title, level }) => (
        <ListItem key={id} component="div" disablePadding>
          <ListItemButton
            component={Link}
            to={`#${encodeURIComponent(id)}`}
            lang={language}
            selected={id === current}
            aria-current={id === current ? 'location' : undefined}
            onClick={(event: MouseEvent) => onChoose?.(event, `#${encodeURIComponent(id)}`)}
            sx={{ minHeight: { xs: 44, lg: 32 }, py: 0.25, pl: level === 2 ? 2 : 3.5, pr: 1.5 }}
          >
            <ListItemText
              primary={title}
              slotProps={{ primary: { variant: 'body2', sx: { fontWeight: id === current ? 700 : 400, overflowWrap: 'anywhere' } } }}
            />
          </ListItemButton>
        </ListItem>
      ))}
    </List>
  );
}
