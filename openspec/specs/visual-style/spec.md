# visual-style Specification

## Purpose
Defines the look and movement shared by every page, so that the application feels like an operations map of the Second
World War while staying readable, fast and usable by everyone.

## Requirements

### Requirement: Pages share the look of an operations map
Every page of the application SHALL use the same colours, typefaces and heading styles, over a ground with contour
lines. The ground MUST NOT show behind running text or tables. The printable list keeps its white paper look.

#### Scenario: Moving between sections
- **WHEN** a user goes from the catalogue to the rules, the wiki and the army builder
- **THEN** the main heading of each page has the same typeface, size and weight

#### Scenario: Printing a list
- **WHEN** a user opens the printable view of a list
- **THEN** it is dark text on white, without contour lines

### Requirement: Typefaces come with the application
The application SHALL serve its own typefaces. It MUST NOT request them, or anything else needed to show a page, from
other servers.

#### Scenario: Other servers unreachable
- **WHEN** a page is opened and only the server of the application responds
- **THEN** it is shown with its typefaces

### Requirement: Text and controls are readable
Text SHALL have a contrast of at least 4.5 to 1 with its background, and the edges of form controls and the focus mark
at least 3 to 1. Colour MUST NOT be the only sign of a state.

#### Scenario: Secondary controls
- **WHEN** a page shows text buttons, inactive tabs or links
- **THEN** their text reaches a contrast of 4.5 to 1

#### Scenario: Missing unit without colour
- **WHEN** a slot lacks its mandatory unit and is seen without colour
- **THEN** an icon and a text still say so

### Requirement: Page changes are animated
Moving to another page SHALL be animated, in at most half a second, without a blank or loading screen in between once
the page is available. Changing filters, sorting or the view of the catalogue MUST NOT count as a page change.

#### Scenario: Opening a unit
- **WHEN** a user opens a unit from its card
- **THEN** its photograph moves from the card to its place in the profile

#### Scenario: Browser without support
- **WHEN** the browser cannot animate page changes
- **THEN** the page changes at once and works the same

### Requirement: Page changes keep the reading position
A new page SHALL open at its top, and going back MUST return to the position where the user was.

#### Scenario: Back to the catalogue
- **WHEN** a user scrolls down the catalogue, opens a unit and goes back
- **THEN** the catalogue shows the same units as before leaving

### Requirement: Actions respond with movement
Cards SHALL react to the pointer and to keyboard focus. In the army builder, a unit placed in a slot MUST be seen
arriving, and the points MUST count up or down to the new total.

#### Scenario: Filling a slot
- **WHEN** a user picks a unit for a slot
- **THEN** the unit drops into the slot and the points count up to the exact new total

### Requirement: Nothing is drawn over units
Pointing at a unit, or focusing it, SHALL NOT draw pencil marks, circles or arrows over it.

#### Scenario: Pointing at a card
- **WHEN** the pointer is over the card of a unit in the catalogue or in a selection dialog
- **THEN** the card lifts and its photograph comes closer, with nothing drawn over them

### Requirement: Movement can be avoided
When the system of the user asks for less motion, the application SHALL show every change at once, without
animations, and with the same content.

#### Scenario: Less motion requested
- **WHEN** a user with that preference opens the home page, a unit and the army builder
- **THEN** nothing slides, grows, is drawn or counts, and everything is visible from the start

### Requirement: Germany is shown with the cross of its vehicles
Wherever the emblem of Germany appears, the application SHALL show the straight-armed cross painted on its vehicles.
The application MUST NOT include the flag with the swastika.

#### Scenario: Places with an emblem
- **WHEN** a German unit, weapon or company is shown in cards, tables, filters, profiles or dialogs
- **THEN** its emblem is the cross

#### Scenario: Old address of the flag
- **WHEN** someone requests the previous image of the flag from the published files
- **THEN** that image is no longer there
