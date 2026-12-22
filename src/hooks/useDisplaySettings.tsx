/**
 * Display settings of the user, kept in the browser. Applies the chosen theme to the whole application.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { DEFAULT_THEME, THEME_IDS, themes, type ThemeId } from '../theme';

interface DisplaySettings {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

export const DISPLAY_SETTINGS_KEY = 'aow:display-settings';

const DisplaySettingsContext = createContext<DisplaySettings | undefined>(undefined);

/** Settings of earlier versions, or that cannot be read, give the default theme. */
function readTheme(): ThemeId {
  try {
    const stored = JSON.parse(localStorage.getItem(DISPLAY_SETTINGS_KEY) ?? 'null') as { theme?: unknown } | null;
    return THEME_IDS.find((id) => id === stored?.theme) ?? DEFAULT_THEME;
  } catch (error) {
    console.warn('[display-settings] Failed to read settings:', error);
    return DEFAULT_THEME;
  }
}

export function DisplaySettingsProvider({ children }: { children: ReactNode }) {
  // Read before the first render, so that no other theme is seen first.
  const [theme, setTheme] = useState(readTheme);

  const value = useMemo<DisplaySettings>(() => ({
    theme,
    setTheme: (next) => {
      setTheme(next);
      try {
        localStorage.setItem(DISPLAY_SETTINGS_KEY, JSON.stringify({ theme: next }));
      } catch (error) {
        console.warn('[display-settings] Failed to save settings:', error);
      }
    },
  }), [theme]);

  return (
    <DisplaySettingsContext.Provider value={value}>
      <ThemeProvider theme={themes[theme]}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </DisplaySettingsContext.Provider>
  );
}

export function useDisplaySettings() {
  const context = useContext(DisplaySettingsContext);
  if (!context) {
    throw new Error('useDisplaySettings must be used inside DisplaySettingsProvider');
  }
  return context;
}
