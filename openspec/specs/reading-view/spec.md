# reading-view Specification

## Purpose
Defines how the texts of the rules and the wiki are shown and how a reader moves inside and between them, so that a rule
can be found and read quickly during a game, on a computer or on a phone.

## Requirements

### Requirement: Text has a comfortable line length
Paragraphs and lists of the rules and the wiki SHALL have at most 80 characters per line on average, on any screen.
Tables MAY be wider than the text, but MUST NOT make the page scroll sideways.

#### Scenario: Wide screen
- **WHEN** a user opens a chapter in a window 1400 or 1920 pixels wide
- **THEN** its full lines have between 60 and 80 characters on average

#### Scenario: Wide table on a phone
- **WHEN** a table does not fit on a phone
- **THEN** the table scrolls on its own and the page does not

### Requirement: Tables are compact
The rows of a table SHALL be only as high as their text and an even margin above and below it.

#### Scenario: Table of values
- **WHEN** a user reads a table whose cells have one line
- **THEN** the space above and below the text of each cell is the same

### Requirement: The sections of a page are always at hand
A text with two or more sections SHALL offer a list of its sections and subsections without returning to the top. In
windows of 1200 pixels or more it MUST stay in sight beside the text; in narrower ones it MUST open from a bar that stays
at the top. The text MUST NOT repeat that list.

#### Scenario: Reading on a wide screen
- **WHEN** a user scrolls down a long chapter on a wide screen
- **THEN** the list of sections is still in sight

#### Scenario: More sections than fit
- **WHEN** the list of sections is higher than the window
- **THEN** it scrolls on its own and the current section stays in sight in it

#### Scenario: On a phone
- **WHEN** a user in the middle of a chapter opens the sections from the bar and chooses one
- **THEN** the list closes and the page shows that section

#### Scenario: Text without sections
- **WHEN** a text has fewer than two sections
- **THEN** no list of sections is offered and no empty space is left for it

### Requirement: The section being read is marked
The list of sections SHALL mark the one being read while the user scrolls, also for screen readers and not only with
colour.

#### Scenario: Scrolling
- **WHEN** a user scrolls from one section to the next
- **THEN** the mark moves to the new section

#### Scenario: End of the page
- **WHEN** a user reaches the end of a text whose last section is short
- **THEN** the last section is the one marked

### Requirement: Sections can be linked
Choosing a section SHALL show it at the first attempt, with its heading not covered, and leave its address in the
browser. Opening that address MUST show the same section, and going back MUST return to the previous position.

#### Scenario: Shared address
- **WHEN** a user opens the address of a section sent by another person
- **THEN** the page opens at that section, with its heading in sight

### Requirement: Chapters can be reached from any point
In windows of 1200 pixels or more, the list of chapters or articles SHALL stay beside the text. In narrower ones it MUST
open from the bar at the top, which names the current one. The current chapter MUST be marked and in sight when the list
is shown.

#### Scenario: Changing chapter on a phone
- **WHEN** a user on a phone opens the list from the bar and chooses a chapter
- **THEN** the list closes and the chapter opens at its top

#### Scenario: All the chapters at a glance
- **WHEN** a user on a phone opens the list of chapters
- **THEN** it shows them one below another, with the subchapters under their chapter

#### Scenario: With the keyboard
- **WHEN** a user opens the list with the keyboard and closes it without choosing
- **THEN** the focus returns to the button that opened it

### Requirement: Chapters are links
Chapters and articles in the lists SHALL be links, with the usual options of the browser.

#### Scenario: Opening in another tab
- **WHEN** a user opens a chapter of the list in another tab
- **THEN** that chapter opens there and the current page does not change

### Requirement: Texts can be read in order
Each chapter and article SHALL end with links to the previous and the next one, with their titles, in the order of the
list. Subchapters MUST come after their chapter.

#### Scenario: From a chapter to its subchapters
- **WHEN** a user finishes a chapter that has subchapters and chooses the next one
- **THEN** its first subchapter opens at its top

#### Scenario: First and last
- **WHEN** a user reads the first or the last text of the list
- **THEN** only the link that leads somewhere is shown

### Requirement: Unknown texts are explained
An address of a chapter or article that does not exist SHALL say so and keep the list to choose another. While a text is
loading, the page MUST NOT show an error.

#### Scenario: Old or mistyped address
- **WHEN** a user opens a chapter that does not exist
- **THEN** the page says that it was not found and the list of chapters can be used
