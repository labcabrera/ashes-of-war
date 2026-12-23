/**
 * Display settings of the user, kept in the browser. Applies the chosen theme to the whole application.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { DEFAULT_THEME, THEME_IDS, themes, type ThemeId } from '../theme';

/** How units are drawn on the table of a battle. */
export type BattleView = 'symbols' | 'photos';

interface Settings {
  theme: ThemeId;
  battleView: BattleView;
}

interface DisplaySettings extends Settings {
  setTheme: (theme: ThemeId) => void;
  setBattleView: (view: BattleView) => void;
}

export const DISPLAY_SETTINGS_KEY = 'aow:display-settings';

const DisplaySettingsContext = createContext<DisplaySettings | undefined>(undefined);

/** Settings of earlier versions, or that cannot be read, give the default ones. */
function readSettings(): Settings {
  try {
    const stored = JSON.parse(localStorage.getItem(DISPLAY_SETTINGS_KEY) ?? 'null') as { theme?: unknown; battleView?: unknown } | null;
    return {
      theme: THEME_IDS.find((id) => id === stored?.theme) ?? DEFAULT_THEME,
      battleView: stored?.battleView === 'photos' ? 'photos' : 'symbols',
    };
  } catch (error) {
    console.warn('[display-settings] Failed to read settings:', error);
    return { theme: DEFAULT_THEME, battleView: 'symbols' };
  }
}

export function DisplaySettingsProvider({ children }: { children: ReactNode }) {
  // Read before the first render, so that no other theme is seen first.
  const [settings, setSettings] = useState(readSettings);

  const value = useMemo<DisplaySettings>(() => {
    const change = (changes: Partial<Settings>) => {
      const next = { ...settings, ...changes };
      setSettings(next);
      try {
        localStorage.setItem(DISPLAY_SETTINGS_KEY, JSON.stringify(next));
      } catch (error) {
        console.warn('[display-settings] Failed to save settings:', error);
      }
    };
    return { ...settings, setTheme: (theme) => change({ theme }), setBattleView: (battleView) => change({ battleView }) };
  }, [settings]);

  return (
    <DisplaySettingsContext.Provider value={value}>
      <ThemeProvider theme={themes[settings.theme]}>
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
