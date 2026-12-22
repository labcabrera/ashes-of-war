# Tasks

## 1. Only NATO symbols

- [x] 1.1 Use `NatoSymbol` in `CompanyCard` and `CompanyDetailPage`, and delete `UnitTypeIcon`, `unitTypeIconUrl` and `public/images/unit-types`; verify that the build passes, that nothing refers to the images and that both pages show the symbol
- [x] 1.2 Remove the choice of icons from the header, the settings and both translation files; verify that no translation key is left unused

## 2. Themes

- [x] 2.1 Turn `src/theme.ts` into a recipe with three palettes, with `colours`, `slotStyles` and `veil` inside the theme; verify with `tests/theme.test.ts` the contrast of the three, raised surfaces included, and that their grounds and panels are darker than before
- [x] 2.2 Make `MapArrows`, `photoCard`, `CompanyCard` and `CompanyDiagram` read the theme; verify that the build passes without the fixed exports and that no colour of the old look is left outside `theme.ts`, except the browser icon and the faction colours
- [x] 2.3 Take the focus mark and the contour lines from the theme; verify by eye in the three themes, and that the printable list stays white
- [x] 2.4 Update `AGENTS.md` with the themes, how to read their colours and the meaning of red and blue; verify that it names existing files and exports

## 3. Choosing a theme

- [x] 3.1 Keep the theme in `useDisplaySettings` and apply it from the provider; verify with unit tests the default, a saved theme, the earlier settings, unreadable content and a browser that refuses to save
- [x] 3.2 Replace the settings menu of the header with the theme menu, with texts in both languages; verify with a component test that it marks the current theme and works with the keyboard
- [x] 3.3 Add a browser test on both sizes that changes the theme with a filter active, reloads and opens the printable list; verify that the filter, the theme and the white paper are kept

## 4. Final check

- [x] 4.1 Run lint, unit tests, build and browser tests; verify that game values and saved armies do not change
- [x] 4.2 Review screenshots of the home page, catalogue, unit profile, company diagram with a missing unit, army builder and rules in the three themes and both sizes; verify that cards, slots and lines can be told apart and that nothing is lost

## 5. Corrections after the review

- [x] 5.1 Give the filters, the text fields and the view buttons an opaque ground, so that the lines of the map do not mix with them; verify by eye in the three themes and both sizes
- [x] 5.2 Show the focus mark on buttons, links, menus and cards, where the component library removed it; verify with a browser test on both sizes
