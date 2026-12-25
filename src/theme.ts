/**
 * Look of the application: an operations map in three themes, which only differ in their colours. Colours,
 * typefaces and movement are decided here, so components use palette names, the fields that `MapStyles` adds
 * to the theme and the constants below instead of values of their own.
 */
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { alpha, createTheme, type Theme } from '@mui/material/styles';

export const THEME_IDS = ['german', 'soviet', 'allied'] as const;
/** Not a faction: the allies are several. */
export type ThemeId = (typeof THEME_IDS)[number];
export const DEFAULT_THEME: ThemeId = 'allied';

/** Colours with a meaning, the same in every theme. */
const signals = {
  /** Grease pencil: actions and what is missing. */
  red: '#ff6b52',
  /** Own forces: links, focus, and what is mandatory or in its place. */
  blue: '#8cc0e4',
  /** What a unit sees on the table of a battle: in the open, and with cover. */
  sightOpen: '#5fd068',
  sightCover: '#ff9a2e',
} as const;

const palettes = {
  /** Field grey and steel. */
  german: {
    ...signals,
    ground: '#111416',
    panel: '#1c2124',
    raised: '#272d31',
    sand: '#e6e8e6',
    muted: '#adb3b3',
    disabled: '#7f8688',
    accent: '#c5ccc8',
    accentDark: '#949c98',
    /** Decorative lines. */
    line: '#474f53',
    /** Hills, which stay behind everything else. */
    relief: '#363e42',
    /** Edges that have to be seen, such as those of form controls. */
    edge: '#7c878c',
    mandatory: '#1a2a33',
    missing: '#331d1b',
  },
  /** Dark earth and brass. Not red, which would hide the actions and what is missing. */
  soviet: {
    ...signals,
    ground: '#17110f',
    panel: '#241b18',
    raised: '#312522',
    sand: '#f0e6d6',
    muted: '#bfae9c',
    disabled: '#8d7c6c',
    accent: '#e0bd6a',
    accentDark: '#b0914a',
    line: '#574439',
    relief: '#42332b',
    edge: '#917a69',
    mandatory: '#1c2830',
    missing: '#3d1a16',
  },
  /** Olive drab and sand. */
  allied: {
    ...signals,
    ground: '#12160f',
    panel: '#1d2319',
    raised: '#283022',
    sand: '#ece7d3',
    muted: '#b3b397',
    disabled: '#82846c',
    accent: '#d8cfae',
    accentDark: '#a89f7c',
    line: '#485139',
    relief: '#373f2c',
    edge: '#7f8a68',
    mandatory: '#1b2930',
    missing: '#351e19',
  },
} satisfies Record<ThemeId, Record<string, string>>;

type Colours = Record<keyof (typeof palettes)[ThemeId], string>;

/** Boxes of the company diagrams. The border style tells them apart as well, for those who cannot see the colours. */
const slotStylesOf = (colours: Colours) => ({
  mandatory: { bgcolor: colours.mandatory, border: `2px solid ${colours.blue}` },
  optional: { bgcolor: colours.panel, border: `2px dashed ${colours.edge}` },
  missing: { bgcolor: colours.missing, border: `3px solid ${colours.red}` },
});

/** Read with `useTheme` or the callback of `sx`, so that they follow the theme of the user. */
interface MapStyles {
  colours: Colours;
  slotStyles: ReturnType<typeof slotStylesOf>;
  /** Dark veil that keeps text readable over a photograph. */
  veil: string;
}

declare module '@mui/material/styles' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Theme extends MapStyles {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface ThemeOptions extends Partial<MapStyles> {}
}

const heading = '"Barlow Condensed", "Arial Narrow", sans-serif';
export const headingFont = { fontFamily: heading, fontWeight: 700, lineHeight: 1.05 } as const;

/** Shared movement. Only transform and opacity are animated; index.css switches it all off on request. */
export const motion = {
  quick: '0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
  slow: '0.45s cubic-bezier(0.2, 0.8, 0.2, 1)',
} as const;

const focusMark = (colours: Colours) => `3px solid ${colours.blue}`;

const createAppTheme = (colours: Colours) => createTheme({
  colours,
  slotStyles: slotStylesOf(colours),
  veil: alpha(colours.ground, 0.86),

  palette: {
    mode: 'dark',
    primary: { main: colours.red, light: '#ff9682', dark: '#ea6049', contrastText: colours.ground },
    secondary: { main: colours.accent, light: colours.sand, dark: colours.accentDark, contrastText: colours.ground },
    info: { main: colours.blue, dark: '#74acd0', contrastText: colours.ground },
    error: { main: colours.red, light: '#ff9682', dark: '#ea6049', contrastText: colours.ground },
    warning: { main: '#e3b95f', dark: '#c9973a', contrastText: colours.ground },
    success: { main: '#b3cc85', contrastText: colours.ground },
    background: { default: colours.ground, paper: colours.panel },
    text: { primary: colours.sand, secondary: colours.muted, disabled: colours.disabled },
    divider: colours.line,
    action: {
      active: colours.sand,
      hover: alpha(colours.sand, 0.08),
      selected: alpha(colours.sand, 0.14),
      disabled: colours.disabled,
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
    MuiCssBaseline: {
      styleOverrides: { ':focus-visible': { outline: focusMark(colours), outlineOffset: 2 } },
    },
    // MUI removes the focus mark of everything that can be pressed. Inside, because lists and tabs cut what is outside.
    MuiButtonBase: {
      styleOverrides: { root: { '&.Mui-focusVisible': { outline: focusMark(colours), outlineOffset: -3 } } },
    },
    MuiIconButton: { styleOverrides: { root: { '&.Mui-focusVisible': { outlineOffset: 0 } } } },
    // The mark goes around the whole card: over a photograph it would not always be seen.
    MuiCardActionArea: { styleOverrides: { root: { '&.Mui-focusVisible': { outline: 'none' } } } },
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
    MuiCard: {
      styleOverrides: {
        root: { backgroundImage: 'none', '&:has(.MuiCardActionArea-root.Mui-focusVisible)': { outline: focusMark(colours), outlineOffset: 2 } },
      },
    },
    MuiDialogTitle: { styleOverrides: { root: { fontSize: '1.75rem' } } },
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 40,
          transition: `transform ${motion.quick}, background-color ${motion.quick}, border-color ${motion.quick}, color ${motion.quick}`,
          '&:active': { transform: 'translateY(1px)' },
          // Outside, because over a red button the blue would not be seen.
          '&.Mui-focusVisible': { outlineOffset: 2 },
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
    MuiToggleButton: {
      styleOverrides: {
        root: {
          color: colours.muted,
          backgroundColor: colours.ground,
          borderColor: colours.edge,
          '&.Mui-selected, &.Mui-selected:hover': { color: colours.sand, backgroundColor: colours.raised },
        },
      },
    },
    // Opaque, because some are over the lines of the map.
    MuiOutlinedInput: { styleOverrides: { root: { backgroundColor: colours.ground }, notchedOutline: { borderColor: colours.edge } } },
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

export const themes: Record<ThemeId, Theme> = {
  german: createAppTheme(palettes.german),
  soviet: createAppTheme(palettes.soviet),
  allied: createAppTheme(palettes.allied),
};
