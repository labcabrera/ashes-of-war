/**
 * Look of the application: an operations map. Colours, typefaces and movement are decided here, so
 * components use palette names and the constants below instead of values of their own.
 */
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { alpha, createTheme } from '@mui/material/styles';

export const colours = {
  ground: '#1b211a',
  panel: '#283025',
  raised: '#323c2e',
  sand: '#ece7d3',
  muted: '#b9b89f',
  accent: '#d8cfae',
  /** Grease pencil: actions and what is missing. */
  red: '#ff6b52',
  /** Own forces: links, focus, and what is mandatory or in its place. */
  blue: '#8cc0e4',
  /** Decorative lines. */
  line: '#59634c',
  /** Edges that have to be seen, such as those of form controls. */
  edge: '#8a9574',
} as const;

const heading = '"Barlow Condensed", "Arial Narrow", sans-serif';
export const headingFont = { fontFamily: heading, fontWeight: 700, lineHeight: 1.05 } as const;

/** Shared movement. Only transform and opacity are animated; index.css switches it all off on request. */
export const motion = {
  quick: '0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
  slow: '0.45s cubic-bezier(0.2, 0.8, 0.2, 1)',
} as const;

/** Dark veil that keeps text readable over a photograph. */
export const veil = alpha(colours.ground, 0.86);

/** Boxes of the company diagrams. The border style tells them apart as well, for those who cannot see the colours. */
export const slotStyles = {
  mandatory: { bgcolor: '#26343a', border: `2px solid ${colours.blue}` },
  optional: { bgcolor: colours.panel, border: `2px dashed ${colours.edge}` },
  missing: { bgcolor: '#3c2420', border: `3px solid ${colours.red}` },
} as const;

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: colours.red, light: '#ff9682', dark: '#ea6049', contrastText: colours.ground },
    secondary: { main: colours.accent, light: colours.sand, dark: '#a89f7c', contrastText: colours.ground },
    info: { main: colours.blue, dark: '#74acd0', contrastText: colours.ground },
    error: { main: colours.red, light: '#ff9682', dark: '#ea6049', contrastText: colours.ground },
    warning: { main: '#e3b95f', dark: '#c9973a', contrastText: colours.ground },
    success: { main: '#b3cc85', contrastText: colours.ground },
    background: { default: colours.ground, paper: colours.panel },
    text: { primary: colours.sand, secondary: colours.muted, disabled: '#85876f' },
    divider: colours.line,
    action: {
      active: colours.sand,
      hover: alpha(colours.sand, 0.08),
      selected: alpha(colours.sand, 0.14),
      disabled: '#85876f',
      disabledBackground: colours.raised,
    },
  },

  typography: {
    fontFamily: 'Barlow, "Segoe UI", sans-serif',
    fontWeightMedium: 600,
    h1: { ...headingFont, fontSize: 'clamp(2.25rem, 1.7rem + 2vw, 3.1rem)' },
    h2: { ...headingFont, fontSize: '1.75rem' },
    h3: { ...headingFont, fontSize: '1.5rem' },
    h4: { ...headingFont, fontSize: '1.375rem' },
    h5: { ...headingFont, fontSize: '1.3rem' },
    h6: { ...headingFont, fontSize: '1.25rem', lineHeight: 1.15 },
    button: { fontFamily: heading, fontSize: '1.1rem', fontWeight: 600, lineHeight: 1.4, textTransform: 'none' },
    overline: { fontFamily: heading, fontSize: '1.1rem', fontWeight: 700, lineHeight: 1.6, letterSpacing: 0, textTransform: 'none' },
    caption: { fontSize: '0.8125rem' },
  },

  shape: { borderRadius: 2 },

  components: {
    MuiAppBar: {
      styleOverrides: {
        root: { backgroundColor: colours.ground, backgroundImage: 'none', border: 0, borderBottom: `1px solid ${colours.line}`, boxShadow: 'none' },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundColor: colours.panel, backgroundImage: 'none', border: `1px solid ${colours.line}` },
      },
    },
    MuiCard: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiDialogTitle: { styleOverrides: { root: { fontSize: '1.75rem' } } },
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 40,
          transition: `transform ${motion.quick}, background-color ${motion.quick}, border-color ${motion.quick}, color ${motion.quick}`,
          '&:active': { transform: 'translateY(1px)' },
        },
        sizeSmall: { minHeight: 36, fontSize: '1.05rem' },
        contained: { boxShadow: 'none', '&:hover': { boxShadow: 'none', transform: 'translateY(-1px)' } },
      },
      variants: [
        // Red is for the main action of a page: the rest are sand and turn red under the pointer.
        { props: { variant: 'text', color: 'primary' }, style: { color: colours.sand, '&:hover': { color: colours.red } } },
        {
          props: { variant: 'outlined', color: 'primary' },
          style: { color: colours.sand, borderColor: colours.edge, '&:hover': { borderColor: colours.sand } },
        },
      ],
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 2, fontWeight: 600 },
        outlined: { borderColor: colours.edge },
      },
    },
    MuiTab: { styleOverrides: { root: { fontSize: '1.2rem', color: colours.muted, '&.Mui-selected': { color: colours.sand } } } },
    MuiTabs: { styleOverrides: { indicator: { height: 3 } } },
    MuiToggleButton: { styleOverrides: { root: { color: colours.muted, borderColor: colours.edge, '&.Mui-selected': { color: colours.sand } } } },
    MuiOutlinedInput: { styleOverrides: { notchedOutline: { borderColor: colours.edge } } },
    MuiInputLabel: { styleOverrides: { root: { '&.Mui-focused': { color: colours.sand } } } },
    MuiCheckbox: { styleOverrides: { root: { color: colours.edge, '&.Mui-checked': { color: colours.sand } } } },
    MuiRadio: { styleOverrides: { root: { color: colours.edge } } },
    MuiSlider: { styleOverrides: { root: { color: colours.accent } } },
    MuiLink: { styleOverrides: { root: { color: colours.blue, textDecorationColor: 'currentColor' } } },
    MuiLinearProgress: { styleOverrides: { root: { backgroundColor: alpha(colours.sand, 0.14) } } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: colours.line },
        head: { fontFamily: heading, fontSize: '1.05rem', fontWeight: 600, lineHeight: 1.2, color: colours.accent },
      },
    },
    MuiListItemButton: {
      styleOverrides: { root: { '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: alpha(colours.sand, 0.12), boxShadow: `inset 3px 0 0 ${colours.red}` } } },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: colours.raised, border: `1px solid ${colours.edge}`, color: colours.sand, fontSize: '0.875rem' },
      },
    },
  },
});

export default theme;
