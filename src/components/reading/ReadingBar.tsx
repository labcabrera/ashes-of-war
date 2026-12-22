/**
 * ReadingBar - on narrow screens, stays at the top and opens the list of texts and the sections of the current one.
 */
import MenuBookIcon from '@mui/icons-material/MenuBook';
import TocIcon from '@mui/icons-material/Toc';
import { Box, Button, Drawer, Paper, Typography } from '@mui/material';
import { useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { TextSection } from '../../utils/asciidoc';
import type { TextEntry } from '../../utils/content';
import SectionList from './SectionList';
import TextList from './TextList';

interface Props {
  entries: TextEntry[];
  base: string;
  current: string;
  /** Name of the list of texts. */
  label: string;
  sections: TextSection[];
  currentSection?: string;
  language: string;
}

export default function ReadingBar({ entries, base, current, label, sections, currentSection, language }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState<'texts' | 'sections'>();
  // The drawer returns the focus to its button when it closes, so the section waits for it to be gone.
  const [chosen, setChosen] = useState<string>();
  const title = entries.find(({ path }) => path === current)?.titleKey;

  const opensElsewhere = (event: MouseEvent) => event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
  const close = () => setOpen(undefined);
  const chooseSection = (event: MouseEvent, hash: string) => {
    if (opensElsewhere(event)) return;
    event.preventDefault();
    setChosen(hash);
    close();
  };
  const goToChosen = () => {
    if (chosen) navigate(chosen);
    setChosen(undefined);
  };

  const drawer = (name: string, id: typeof open, list: JSX.Element) => (
    <Drawer
      anchor="bottom"
      open={open === id}
      onClose={close}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-label': name,
          sx: { maxHeight: '75dvh', display: 'flex', flexDirection: 'column', pb: 'env(safe-area-inset-bottom)' },
        },
        transition: { onExited: id === 'sections' ? goToChosen : undefined },
      }}
    >
      <Typography variant="overline" sx={{ px: 2, pt: 1.5, pb: 1, borderBottom: 1, borderColor: 'divider' }}>{name}</Typography>
      {list}
    </Drawer>
  );

  return (
    <Paper sx={{ position: 'sticky', top: { xs: 58, sm: 64 }, zIndex: 2, p: 0.5, display: 'flex', gap: 0.5 }}>
      <Button
        color="inherit"
        startIcon={<MenuBookIcon />}
        aria-haspopup="dialog"
        aria-expanded={open === 'texts'}
        aria-label={title ? `${label}: ${t(title)}` : label}
        onClick={() => setOpen('texts')}
        sx={{ flex: '1 1 0', minWidth: 0, minHeight: 44, justifyContent: 'flex-start' }}
      >
        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t(title ?? label)}</Box>
      </Button>
      {sections.length > 0 && (
        <Button
          color="inherit"
          startIcon={<TocIcon />}
          aria-haspopup="dialog"
          aria-expanded={open === 'sections'}
          onClick={() => setOpen('sections')}
          sx={{ flexShrink: 0, minHeight: 44 }}
        >
          {t('reading.sections')}
        </Button>
      )}
      {drawer(label, 'texts', <TextList entries={entries} base={base} current={current} label={label} onChoose={(event) => opensElsewhere(event) || close()} />)}
      {drawer(t('reading.sections'), 'sections',
        <SectionList sections={sections} current={currentSection} language={language} onChoose={chooseSection} />)}
    </Paper>
  );
}
