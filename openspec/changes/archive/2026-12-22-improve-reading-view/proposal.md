# Proposal

## Why

The rules are read during a game, often on a phone, but their pages make it slow to find something: lines have about
120 characters, the contents disappear on scrolling, and on a phone the 20 chapters are a row of buttons. The wiki
shares the same view and the same problems.

## What Changes

- Text has a comfortable line length. Tables can use the whole panel, and their rows lose the extra height they have today.
- The contents of a page stay in sight on wide screens, at the right of the text, and mark the section being read.
- On phones and narrow windows, a bar that stays at the top opens the list of chapters and the sections of the page.
  It replaces the row of buttons.
- Each chapter and article ends with links to the previous and the next one.
- Chapters and articles in the lists become real links, which can be opened in another tab.
- An unknown chapter or article says that it does not exist, instead of a general error.

Not included: search in the rules, links between texts and catalogue, the cover of the wiki, and any change to the texts
themselves or to the addresses of the chapters.

## Capabilities

### New Capabilities

- `reading-view`: how the texts of the rules and the wiki are laid out and how a reader moves inside and between them.

### Modified Capabilities

None.

## Impact

- `RulesChapterPage`, `WikiArticlePage`, and the components of `src/components/rules` and `src/components/wiki`, which
  become one shared set. `RulesPage`, which no route uses, is deleted.
- `src/utils/asciidoc.ts` (styles and contents), `src/hooks/useCurrentInView.ts` (now for vertical lists) and
  `useSectionInView`.
- Both translation files, `AGENTS.md`, unit tests and `e2e/reading.spec.ts`.
- AsciiDoc files, their indexes, game data, saved armies and dependencies do not change.
