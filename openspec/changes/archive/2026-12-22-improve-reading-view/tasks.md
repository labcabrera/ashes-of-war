# Tasks

## 1. Shared view

- [x] 1.1 Create the shared list of entries from both indexes, with the reading order; verify with unit tests the paths of subchapters, the order, and the previous and next of the first, a middle and the last text
- [x] 1.2 Move both pages to shared components in `src/components/reading`, with links in the lists, and delete the duplicated components and `RulesPage`; verify that `pages.spec.ts` passes and with a browser test that a chapter opens in another tab
- [x] 1.3 Say when a text does not exist, with texts in both languages, and never show an error while loading; verify with a browser test of an unknown chapter and an unknown article
- [x] 1.4 Update `AGENTS.md` with the shared view and the contents taken from the headings; verify that it names existing files

## 2. Reading

- [x] 2.1 Limit the line length and let tables use the whole panel; verify with a browser test that full lines have 60 to 80 characters on average at 1400 and 1920 pixels
- [x] 2.2 Remove the extra height of table rows; verify with a browser test that the space above and below the text of a cell is the same, and by eye in notes that contain tables

## 3. Sections

- [x] 3.1 Return the sections with the converted text and turn off the list of Asciidoctor; verify with unit tests a text with subsections, one without headings, a numbered article and an English file
- [x] 3.2 Show the sections beside the text on wide screens, with the current one marked and in sight; verify with browser tests scrolling, the end of the page, and a text without sections
- [x] 3.3 Adapt the tests of links to sections in `reading.spec.ts` to the new list; verify that the first click, going back and a shared address still work

## 4. Narrow screens

- [x] 4.1 Add the bar with the drawers of chapters and sections, remove the row of buttons, turn `useCurrentInView` to vertical lists, and adjust the room above the headings; verify with browser tests on a phone that both drawers close on choosing, that the section stays in sight and that the current chapter can be seen in the list
- [x] 4.2 Verify with a browser test that the drawers open and close with the keyboard and return the focus

## 5. Reading order

- [x] 5.1 Add the links to the previous and next text, with texts in both languages; verify with a browser test the first text, a chapter with subchapters and the last one, and that each opens at its top

## 6. Final check

- [x] 6.1 Run lint, unit tests, build and browser tests; verify that all pass
- [x] 6.2 Review screenshots of a long chapter, a chapter without sections, the keywords and a wiki article at 390, 1000, 1200 and 1920 pixels, in the three themes; verify that nothing is cut or overlaps
