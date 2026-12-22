# Tasks

## 1. Emblems and base

- [x] 1.1 Draw `german.svg`, use it from `factionFlagUrl` and delete the JPG; verify with a test that every faction has its emblem, and by eye in cards, tables, filters, profiles and dialogs
- [x] 1.2 Add the typefaces and the new theme (colours, headings, buttons, tabs, chips, tables, forms, dialogs); verify the contrast of the pairs in use with a unit test and that no page requests other servers
- [x] 1.3 Add the ground with contour lines, the header, the footer and the browser icon; verify on both sizes and that the printable list stays white
- [x] 1.4 Move the fixed colours of the components to the theme and add `PageHeading` to every page; verify that every page has one `h1` with the same style
- [x] 1.5 Update `AGENTS.md` with the tokens, headings and emblems; verify that it names existing files

## 2. Page changes

- [ ] 2.1 Load the routes through the router, with a loading line; verify that opening each section for the first time shows no spinner on the whole screen
- [ ] 2.2 Animate page changes and restore the scroll position; verify with browser tests that profiles open at the top, that going back returns to the same units and that filters do not move the page
- [ ] 2.3 Make the photograph travel between the card and the profile of units and companies; verify in both directions, also with the keyboard
- [ ] 2.4 Switch everything off when less motion is requested; verify with a browser test in that mode

## 3. Catalogue, profiles and dialogs

- [ ] 3.1 Give units, weapons and companies the new cards, with their entrance and their reaction to the pointer and focus; verify that nothing is drawn over a unit
- [ ] 3.2 Rebuild the head of the unit profile around the photograph, with large figures and movement bars; verify with a small photograph, a large one and one without photograph
- [ ] 3.3 Adapt tables, filters, the comparison and the weapon profile; verify on both sizes without horizontal overflow

## 4. Army builder

- [ ] 4.1 Restyle the diagram, with lines that draw themselves, and tell mandatory, optional and missing slots apart; verify also in greyscale
- [ ] 4.2 Animate the arrival of units and the count of points; verify that the final figure is exact after quick changes
- [ ] 4.3 Make the summary of the list clearer: points first, then what is missing; verify with an empty, an incomplete and a complete list

## 5. Home and other pages

- [ ] 5.1 Build the new home page with the map, the photograph and the arrows; verify on both sizes and with less motion
- [ ] 5.2 Restyle the rules, the wiki index as cards and the campaign page; verify the longest chapter and a table on a phone

## 6. Final check

- [ ] 6.1 Run lint, unit tests, build and browser tests; verify that game values and saved armies do not change
- [ ] 6.2 Review screenshots of every page on both sizes next to the previous ones; verify that there is no overflow, overlap or text without translation

## Workflow follow-up

- Show the result to the owner before merging into `develop`.
- Archive the change once it is merged.
