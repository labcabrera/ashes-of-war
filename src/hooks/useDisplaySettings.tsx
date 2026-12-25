/**
 * Display settings of the user, kept in the browser. Applies the chosen theme to the whole application.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { COMPUTER_SPEEDS, type ComputerSpeed } from '../utils/computerSpeed';
import { DEFAULT_THEME, THEME_IDS, themes, type ThemeId } from '../theme';

/** How units are drawn on the table of a battle. */
export type BattleView = 'symbols' | 'photos';

interface Settings {
  theme: ThemeId;
  battleView: BattleView;
  /** Whether the units on the table have their name over them. */
  hasUnitNames: boolean;
  /** Whether the distance of the units in command is drawn. */
  hasCommandAuras: boolean;
  /** Whether the objectives are drawn. */
  hasObjectiveMarks: boolean;
  /** Whether their range is drawn too. */
  hasObjectiveRanges: boolean;
  /** Whether what the chosen unit sees is drawn, and the enemies in sight highlighted. */
  hasSightZone: boolean;
  /** Whether the directions that the chosen unit can fire at are drawn. */
  hasFiringArcs: boolean;
  computerSpeed: ComputerSpeed;
}

interface DisplaySettings extends Settings {
  setTheme: (theme: ThemeId) => void;
  setBattleView: (view: BattleView) => void;
  setHasUnitNames: (hasUnitNames: boolean) => void;
  setHasCommandAuras: (hasCommandAuras: boolean) => void;
  setHasObjectiveMarks: (hasObjectiveMarks: boolean) => void;
  setHasObjectiveRanges: (hasObjectiveRanges: boolean) => void;
  setHasSightZone: (hasSightZone: boolean) => void;
  setHasFiringArcs: (hasFiringArcs: boolean) => void;
  setComputerSpeed: (computerSpeed: ComputerSpeed) => void;
}

export const DISPLAY_SETTINGS_KEY = 'aow:display-settings';

const DisplaySettingsContext = createContext<DisplaySettings | undefined>(undefined);

/** Settings of earlier versions, or that cannot be read, give the default ones. */
function readSettings(): Settings {
  try {
    const stored = JSON.parse(localStorage.getItem(DISPLAY_SETTINGS_KEY) ?? 'null') as { theme?: unknown; battleView?: unknown; hasUnitNames?: unknown; hasCommandAuras?: unknown; hasObjectiveMarks?: unknown; hasObjectiveRanges?: unknown; hasSightZone?: unknown; hasFiringArcs?: unknown; computerSpeed?: unknown } | null;
    return {
      theme: THEME_IDS.find((id) => id === stored?.theme) ?? DEFAULT_THEME,
      battleView: stored?.battleView === 'photos' ? 'photos' : 'symbols',
      hasUnitNames: stored?.hasUnitNames === true,
      hasCommandAuras: stored?.hasCommandAuras === true,
      hasObjectiveMarks: stored?.hasObjectiveMarks !== false,
      hasObjectiveRanges: stored?.hasObjectiveRanges !== false,
      hasSightZone: stored?.hasSightZone !== false,
      hasFiringArcs: stored?.hasFiringArcs !== false,
      computerSpeed: COMPUTER_SPEEDS.find((speed) => speed === stored?.computerSpeed) ?? 'normal',
    };
  } catch (error) {
    console.warn('[display-settings] Failed to read settings:', error);
    return { theme: DEFAULT_THEME, battleView: 'symbols', hasUnitNames: false, hasCommandAuras: false, hasObjectiveMarks: true, hasObjectiveRanges: true, hasSightZone: true, hasFiringArcs: true, computerSpeed: 'normal' };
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
    return {
      ...settings,
      setTheme: (theme) => change({ theme }),
      setBattleView: (battleView) => change({ battleView }),
      setHasUnitNames: (hasUnitNames) => change({ hasUnitNames }),
      setHasCommandAuras: (hasCommandAuras) => change({ hasCommandAuras }),
      setHasObjectiveMarks: (hasObjectiveMarks) => change({ hasObjectiveMarks }),
      setHasObjectiveRanges: (hasObjectiveRanges) => change({ hasObjectiveRanges }),
      setHasSightZone: (hasSightZone) => change({ hasSightZone }),
      setHasFiringArcs: (hasFiringArcs) => change({ hasFiringArcs }),
      setComputerSpeed: (computerSpeed) => change({ computerSpeed }),
    };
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
