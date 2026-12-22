# Tasks

## 1. Keywords and their entries

- [x] 1.1 Separate keywords into family and values in `src/domain`, and use it for the labels; verify with unit tests `radio`, `transport-10`, `hq`, `hq-2` and `section-command-1-6`
- [x] 1.2 Filter the catalogue by family, with Transport as an option in both languages; verify with unit tests that it finds every capacity and that the earlier addresses still work
- [x] 1.3 Give the entries of the Keywords chapter the anchor of their keyword, turn the mentions of other entries and of the chain of command into links, and leave the rest of the text as it is; verify by reviewing the diff that no rule changes
- [x] 1.4 Add the test of keywords without a rule; verify that it fails with a new keyword without an entry and with a deleted anchor

## 2. Rule of a keyword

- [x] 2.1 Return a section of a converted text by its id, without `TODO` blocks; verify with unit tests a complete entry, a mixed one, one with only `TODO`, a missing one and one with notes
- [x] 2.2 Document in `AGENTS.md` how an entry is linked to its keyword; verify that it names existing files

## 3. Dialog

- [x] 3.1 Create the dialog with name, value, rule, pending, language, error and loading states, loaded on first opening, with texts in both languages; verify with component tests each state, and that the main bundle does not include Asciidoctor
- [x] 3.2 Move between the keywords of the unit and through the links of a rule, with the way back; verify with component tests both, and a unit with a single keyword
- [x] 3.3 Add the links to the rules and to the filtered catalogue; verify with a browser test that each one leads to its place and that going back returns to the unit

## 4. Units

- [x] 4.1 Use it in the profile and in the comparison of units, where each keyword opens the dialog with the ones of its own unit; verify with component tests of both pages
- [x] 4.2 Add browser tests on both sizes that open it with the keyboard, move to another keyword and close it; verify that the focus returns and that the page is not wider than a phone

## 5. Final check

- [x] 5.1 Run lint, unit tests, build and browser tests; verify that all pass and that game values do not change
- [x] 5.2 Review screenshots of a complete rule, a pending one, one with an undefined value and the comparison, on both sizes and in the three themes; verify that nothing is cut or overlaps
