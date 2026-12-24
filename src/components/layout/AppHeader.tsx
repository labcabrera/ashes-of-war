/**
 * AppHeader — top navigation bar with route links, theme menu and language switcher.
 * Navigation: Rules, Units, Companies, Army Builder, Maps, Battles, Campaign, Wiki.
 * The title links to the home page.
 * Language switcher persists selection to localStorage key "aow:i18n-locale".
 */
import { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LanguageIcon from '@mui/icons-material/Language';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from '../../theme';
import { LOCALE_KEY } from '../../i18n';
import GameIcon, { type SectionId } from '../symbols/GameIcon';
import ThemeMenu from './ThemeMenu';

/** From this width the links fit in both languages. Below, they are in a menu. */
const WIDE = '@media (min-width: 1000px)';
/** From this one there is also room for their icons. */
const WITH_ICONS = '@media (min-width: 1200px)';

const NAV_LINKS: Array<{ to: string; label: string; icon: SectionId; end: boolean }> = [
  { to: '/rules', label: 'nav.rules', icon: 'rules', end: false },
  { to: '/units', label: 'nav.units', icon: 'units', end: false },
  { to: '/companies', label: 'nav.companies', icon: 'companies', end: false },
  { to: '/army-builder', label: 'nav.armyBuilder', icon: 'armyBuilder', end: false },
  { to: '/maps', label: 'nav.maps', icon: 'maps', end: false },
  { to: '/battles', label: 'nav.battles', icon: 'battles', end: false },
  { to: '/campaign', label: 'nav.campaign', icon: 'campaign', end: false },
  { to: '/wiki', label: 'nav.wiki', icon: 'wiki', end: false },
];

export default function AppHeader() {
  const { t, i18n } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [languageAnchor, setLanguageAnchor] = useState<null | HTMLElement>(null);

  const handleLanguage = (newLang: string) => {
    i18n.changeLanguage(newLang);
    localStorage.setItem(LOCALE_KEY, newLang);
    setLanguageAnchor(null);
  };

  const navButtonSx = {
    justifyContent: 'flex-start',
    minWidth: 0,
    fontSize: '1.15rem',
    color: 'text.secondary',
    '&::after': {
      content: '""',
      position: 'absolute',
      left: 8,
      right: 8,
      bottom: 2,
      height: 3,
      bgcolor: 'primary.main',
      transform: 'scaleX(0)',
      transformOrigin: 'left',
      transition: `transform ${motion.quick}`,
    },
    '&.active, &:hover': { color: 'text.primary', bgcolor: 'transparent' },
    '&.active::after, &:hover::after': { transform: 'scaleX(1)' },
  };

  return (
    <AppBar position="sticky">
      <Toolbar sx={{ gap: 1, minHeight: { xs: 58, sm: 64 } }}>
        <IconButton
          color="inherit"
          edge="start"
          onClick={() => setMobileMenuOpen(true)}
          aria-label={t('nav.menu')}
          sx={{ [WIDE]: { display: 'none' } }}
        >
          <MenuIcon />
        </IconButton>

        <Typography
          variant="h6"
          component={NavLink}
          viewTransition
          to="/"
          sx={{
            mr: 0.5,
            [WIDE]: { mr: 2 },
            fontSize: '1.6rem',
            color: 'text.primary',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          Ashes of War
        </Typography>

        <Stack direction="row" spacing={0.5} sx={{ display: 'none', [WIDE]: { display: 'flex' } }}>
          {NAV_LINKS.map(({ to, label, icon, end }) => (
            <Button
              key={to}
              component={NavLink}
          viewTransition
              to={to}
              end={end}
              color="inherit"
              size="small"
              sx={navButtonSx}
            >
              <GameIcon icon={icon} sx={{ display: 'none', [WITH_ICONS]: { display: 'block' }, mr: 0.6, fontSize: 20 }} />
              {t(label)}
            </Button>
          ))}
        </Stack>

        <Box sx={{ flexGrow: 1 }} />

        <ThemeMenu />

        <IconButton
          color="inherit"
          onClick={(event) => setLanguageAnchor(event.currentTarget)}
          aria-label={t('language.select')}
          aria-controls={languageAnchor ? 'language-menu' : undefined}
          aria-haspopup="menu"
          aria-expanded={languageAnchor ? 'true' : undefined}
        >
          <LanguageIcon />
          <Typography component="span" sx={{ ml: 0.75, fontSize: '0.82rem', fontWeight: 700 }}>
            {(i18n.resolvedLanguage ?? 'en').toUpperCase()}
          </Typography>
        </IconButton>
        <Menu
          id="language-menu"
          anchorEl={languageAnchor}
          open={Boolean(languageAnchor)}
          onClose={() => setLanguageAnchor(null)}
        >
          <MenuItem selected={(i18n.resolvedLanguage ?? 'en') === 'en'} onClick={() => handleLanguage('en')}>
            {t('language.en')}
          </MenuItem>
          <MenuItem selected={(i18n.resolvedLanguage ?? 'en') === 'es'} onClick={() => handleLanguage('es')}>
            {t('language.es')}
          </MenuItem>
        </Menu>
      </Toolbar>
      <Drawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)}>
        <Box sx={{ width: 290, pt: 1 }} role="navigation" aria-label={t('nav.menu')}>
          <Typography variant="h6" sx={{ px: 2, py: 1, fontWeight: 700 }}>
            Ashes of War
          </Typography>
          <List>
            {NAV_LINKS.map(({ to, label, icon, end }) => (
              <ListItemButton
                key={to}
                component={NavLink}
          viewTransition
                to={to}
                end={end}
                onClick={() => setMobileMenuOpen(false)}
                sx={{
                  '&.active': {
                    bgcolor: 'action.selected',
                    color: 'secondary.main',
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}><GameIcon icon={icon} /></ListItemIcon>
                <ListItemText primary={t(label)} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>
    </AppBar>
  );
}
