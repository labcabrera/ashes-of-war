# Design

## Context

See proposal.md for the motivation. Rules and wiki have nearly identical pages, lists and content components, which
differ in the index type, the width and the texts. Every Spanish file asks Asciidoctor for a table of contents with
`:toc:`; the English ones do not. Asciidoctor gives an id to each heading. The header is sticky, 58 or 64 pixels high.

## Goals / Non-Goals

**Goals:**

- One implementation for both sections.
- No change to the AsciiDoc files.

**Non-Goals:**

- Smooth scrolling, printing the rules, or collapsing chapters in the list.

## Decisions

**One shared view.** `src/components/reading` holds the layout, the list of texts, the list of sections, the bar and the
links to the previous and next text. Both pages turn their index into the same list of entries (`path`, `titleKey`,
`depth`, `file`), and that flat list also gives the reading order. Keeping two copies would mean making every change twice.

**A single breakpoint, `lg` (1200 px).** From there on, three columns: texts (260 px), text, sections (220 px). Below, one
column with the bar. An intermediate layout with two columns was discarded: it would need a third way of showing the
sections. When there are no sections, the third column is not reserved.

**Line length on the text, not on the panel.** Paragraphs, lists and notes get a maximum width in `ch`; the panel is
somewhat wider, and tables use all of it. The width is about `61ch`, because `ch` is the width of a zero, wider than the
average letter: the value is adjusted by measuring real lines.

**Sections read from the HTML.** They are the `h2` and `h3` with id of the converted text. Asciidoctor's own list is
turned off with the attribute `toc!` in the conversion, which prevails over the files. Reusing its HTML was discarded: it
cannot mark the current section, and the English files do not have it. The conversion returns the HTML and the sections
together, so it runs once.

**Current section by position.** It is the last heading above a line just below the header, or the last one at the end of
the page. It is read on scroll, at most once per frame. An `IntersectionObserver` gives no answer inside a section
longer than the screen. The mark uses `aria-current="location"`, weight and a line at the side.

**Drawers for the bar.** The bar has two buttons, with the name of the current text and "On this page". Each opens an MUI
`Drawer` from the bottom, within reach of the thumb, that already handles focus and the Escape key. Choosing a section
closes the drawer first: the return of the focus must not undo the jump, so the focus goes to the section.

**Links to sections keep going through the router**, with `useRouterLinks` and `useSectionInView`. A native `#` link shares
the history key of all the others, and `ScrollRestoration` undoes the jump. `scrollMarginTop` adjusts to the height of the
new bar.

**Lists that keep the current element in sight.** `useCurrentInView` moved the row of buttons sideways; it now moves the
lists of texts and sections up and down, only when the current element is out of sight.

**Compact tables.** Asciidoctor wraps each cell in a paragraph, whose lower margin causes the extra height. It is removed
from the last paragraph of a cell.

## Risks / Trade-offs

- [The jump and the closing of the drawer compete for focus and position] → browser test on a phone that checks the
  position after the drawer is gone.
- [Three columns are tight at 1200 px] → the text column can shrink to about 60 characters; screenshots at that width.
- [Reading positions on scroll on slow phones] → once per frame, and the page is only drawn again when the section changes.
- [Long titles in the bar] → they are cut with an ellipsis; the full title is the heading of the page.
