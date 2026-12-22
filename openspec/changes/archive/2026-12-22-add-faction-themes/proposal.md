# Proposal

## Why

The display menu offers two sets of icons for unit types, but the drawn ones only appear on company cards and profiles:
everything else already uses NATO symbols. That menu is worth more as a choice of look: players want the application
to match the side they play, on a darker ground than today's.

## What Changes

- NATO symbols become the only icons of unit types. The choice between drawn icons and symbols disappears, together
  with the 12 drawn images.
- Three themes replace the current look: Germans (field grey and steel), Soviets (dark earth and brass) and Allies
  (olive drab and sand). All three are somewhat darker than the current one.
- The settings menu of the header becomes a theme menu. The choice is kept in the browser and applies at once.
- Someone who has not chosen sees the Allied theme, the closest to the current look.
- The theme only changes colours. It does not filter the catalogue or choose the faction of a list.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `visual-style`: adds the themes, their menu and the NATO symbols as the only icons of unit types; the shared look and
  the contrast rules now apply to each theme.

## Impact

- `src/theme.ts`, `src/main.tsx`, `src/App.tsx` and `src/index.css`; `src/hooks/useDisplaySettings.ts`.
- Components that import fixed colours: `MapArrows`, `photoCard`, `CompanyCard` and `CompanyDiagram`. The ground in
  `AppLayout`, and the menu in `AppHeader`.
- `UnitTypeIcon`, `src/utils/images.ts` and `public/images/unit-types` (deleted).
- Both translation files, `AGENTS.md`, unit tests and browser tests.
- The browser key `aow:display-settings` changes its content. Saved armies, game data and dependencies do not change.
