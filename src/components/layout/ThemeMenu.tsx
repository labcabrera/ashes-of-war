/**
 * ThemeMenu - button of the header that opens the list of themes, each with a sample of its colours.
 */
import { useState } from 'react';
import { Box, IconButton, Menu, MenuItem } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import PaletteIcon from '@mui/icons-material/PaletteOutlined';
import { useTranslation } from 'react-i18next';
import { useDisplaySettings } from '../../hooks/useDisplaySettings';
import { THEME_IDS, themes } from '../../theme';

export default function ThemeMenu() {
  const { t } = useTranslation();
  const { theme, setTheme } = useDisplaySettings();
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);

  return (
    <>
      <IconButton
        color="inherit"
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-label={t('theme.select')}
        aria-controls={anchor ? 'theme-menu' : undefined}
        aria-haspopup="menu"
        aria-expanded={anchor ? 'true' : undefined}
      >
        <PaletteIcon />
      </IconButton>
      <Menu id="theme-menu" anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {THEME_IDS.map((id) => {
          const { ground, panel, accent } = themes[id].colours;
          return (
            <MenuItem
              key={id}
              role="menuitemradio"
              aria-checked={theme === id}
              selected={theme === id}
              onClick={() => {
                setTheme(id);
                setAnchor(null);
              }}
              sx={{ gap: 1.5 }}
            >
              <Box aria-hidden sx={{ display: 'flex', border: 1, borderColor: themes[id].colours.edge }}>
                {[ground, panel, accent].map((colour) => (
                  <Box key={colour} sx={{ width: 16, height: 20, bgcolor: colour }} />
                ))}
              </Box>
              <Box sx={{ flex: 1 }}>{t(`theme.${id}`)}</Box>
              <CheckIcon fontSize="small" sx={{ visibility: theme === id ? 'visible' : 'hidden' }} />
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
}
