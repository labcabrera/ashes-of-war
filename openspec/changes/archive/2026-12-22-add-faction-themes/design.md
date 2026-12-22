# Design

## Context

- `src/theme.ts` exports one MUI theme plus fixed constants (`colours`, `slotStyles`, `veil`). Four components import
  the constants directly, so they would not follow a change of theme.
- Two colours live outside it: the focus mark in `index.css` and the contour lines in `public/images/map.svg`.
- `ThemeProvider` is in `main.tsx`, above `DisplaySettingsProvider`, which is in `App.tsx`.
- `UnitTypeIcon` is used only by `CompanyCard` and `CompanyDetailPage`. `NatoSymbol` already draws every unit type.
- `ArmyPrintPage` has a white theme of its own.

## Goals / Non-Goals

**Goals:** one place that defines the three palettes, and components that cannot use a colour outside them.

**Non-Goals:** a light theme; following the preference of the system; other photographs, typefaces or shapes for each
theme; changing the colours that identify factions in filters; keeping several open tabs in step.

## Decisions

### 1. Three palettes, one recipe
`createAppTheme(colours)` builds the MUI theme from a palette, and `themes` holds the three results. Everything that is
not a colour stays shared.

| Token | Germans | Soviets | Allies | Before |
| --- | --- | --- | --- | --- |
| Ground | `#111416` | `#17110f` | `#12160f` | `#1b211a` |
| Panel | `#1c2124` | `#241b18` | `#1d2319` | `#283025` |
| Raised | `#272d31` | `#312522` | `#283022` | `#323c2e` |
| Text | `#e6e8e6` | `#f0e6d6` | `#ece7d3` | `#ece7d3` |
| Secondary text | `#adb3b3` | `#bfae9c` | `#b3b397` | `#b9b89f` |
| Accent | `#c5ccc8` | `#e0bd6a` | `#d8cfae` | `#d8cfae` |
| Accent, dark | `#949c98` | `#b0914a` | `#a89f7c` | `#a89f7c` |
| Line | `#474f53` | `#574439` | `#485139` | `#59634c` |
| Control edge | `#7c878c` | `#917a69` | `#7f8a68` | `#8a9574` |
| Mandatory slot | `#1a2a33` | `#1c2830` | `#1b2930` | `#26343a` |
| Missing slot | `#331d1b` | `#3d1a16` | `#351e19` | `#3c2420` |

The contrast was calculated on every background of each theme, raised surfaces and slots included: at least 6.4 to 1
for texts, 4.9 for red, 7.0 for blue and 3.7 for control edges. The exact tones can be adjusted by eye while the test
passes.

Disabled text, now fixed at `#85876f`, also becomes part of each palette.

### 2. Red and blue keep their meaning
Red `#ff6b52` (actions, missing), blue `#8cc0e4` (links, focus, mandatory), warning and success are the same in the
three themes. The Soviet theme gets its character from brown and brass, not from red: a red ground or red headings would
hide the actions and the missing units. Swastikas, runes or party emblems are not used in any theme.

### 3. Colours travel in the MUI theme
`colours`, `slotStyles` and `veil` become fields of the theme, typed by extending MUI's `Theme`. Components read them
with `useTheme` or the `sx` callback, and the fixed exports disappear, so the type check finds any use left behind.
`motion` and `headingFont` stay as constants.

Alternative: CSS variables. MUI supports them, but `alpha()` and the contrast test need real values, and the gain
(changing theme without rendering again) does not matter for something done rarely.

### 4. The provider moves together with the settings
`DisplaySettingsProvider` keeps the chosen theme, and an inner component passes it to `ThemeProvider` and `CssBaseline`.
The settings are read synchronously before the first render, so the first image already has the right colours.

### 5. Stored settings
The key stays `aow:display-settings`, with `{ "theme": "german" | "soviet" | "allied" }`. Any other value, the earlier
`unitTypeIconStyle` included, gives the Allied theme; the old field is lost at the next save. No version is needed: it
is a preference, not data of the user. A failure to write is logged and the theme changes anyway.

The ids are not `FactionId` values on purpose: "Allies" covers several factions.

### 6. Focus mark and contour lines
The focus outline moves from `index.css` to the global styles of the theme. The ground uses `map.svg` as a CSS mask
over the control edge colour of the theme, so one file serves the three and only the opacity of its lines counts. The
line colour was too faint on the darker grounds.

### 7. The menu
The gear becomes a palette icon in the same place, between the navigation and the language, visible on every size. Each
item is a `menuitemradio` with its name and three small samples (ground, panel, accent). Choosing one closes the menu.

### 8. Only NATO symbols
`UnitTypeIcon` is deleted and its two uses call `NatoSymbol`. `unitTypeIconUrl` and the 12 PNG files go too; they
remain in the git history.

## Risks / Trade-offs

- [Everyone sees a different look after updating] → The default is the closest to the current one, and the release notes
  mention the menu.
- [Panels and ground are closer to black, so shadows separate cards less] → Cards keep their border, and the review of
  screenshots checks it.
- [A component keeps a colour of the old look] → The fixed exports are removed, and a search for colour values outside
  `theme.ts` is part of the tasks.
- [Browser tests would triple if every page ran with every theme] → Contrast is checked with unit tests for the three;
  the browser tests check changing, remembering and printing.
