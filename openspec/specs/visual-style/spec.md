# visual-style Specification

## Purpose
Defines the look and movement shared by every page, so that the application feels like an operations map of the Second
World War while staying readable, fast and usable by everyone.

## Requirements

### Requirement: Pages share the look of an operations map
Every page of the application SHALL use the colours of the chosen theme, and the same typefaces and heading styles,
over a ground with contour lines. The ground MUST NOT show behind running text or tables. The printable list keeps its
white paper look in every theme.

#### Scenario: Moving between sections
- **WHEN** a user goes from the catalogue to the rules, the wiki and the army builder
- **THEN** the main heading of each page has the same typeface, size and weight, and the theme does not change

#### Scenario: Printing a list
- **WHEN** a user opens the printable view of a list with any theme
- **THEN** it is dark text on white, without contour lines

### Requirement: Typefaces come with the application
The application SHALL serve its own typefaces. It MUST NOT request them, or anything else needed to show a page, from
other servers.

#### Scenario: Other servers unreachable
- **WHEN** a page is opened and only the server of the application responds
- **THEN** it is shown with its typefaces

### Requirement: Text and controls are readable
In every theme, text SHALL have a contrast of at least 4.5 to 1 with its background, and the edges of form controls and
the focus mark at least 3 to 1. Colour MUST NOT be the only sign of a state. The colours of actions, of what is missing
and of links MUST mean the same in every theme.

#### Scenario: Secondary controls
- **WHEN** a page shows text buttons, inactive tabs or links in any theme
- **THEN** their text reaches a contrast of 4.5 to 1

#### Scenario: Moving with the keyboard
- **WHEN** a user moves with the keyboard through the header, the filters and the cards
- **THEN** a mark in the colour of the focus surrounds the element that has it

#### Scenario: Missing unit without colour
- **WHEN** a slot lacks its mandatory unit and is seen without colour
- **THEN** an icon and a text still say so

#### Scenario: Missing unit in the Soviet theme
- **WHEN** a slot lacks its mandatory unit and the theme is the Soviet one
- **THEN** it is told apart from the panels around it as clearly as in the other themes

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

### Requirement: The user chooses among three themes
The application SHALL offer three themes: Germans, Soviets and Allies. Each MUST have its own colours for the ground,
the panels, the lines and the headings, and the ground and panels of all three MUST be darker than `#1b211a` and
`#283025`, those used before the themes existed. A theme MUST change only colours: never content, layout, filters or
the faction of a list.

#### Scenario: Changing the theme
- **WHEN** a user on any page chooses another theme
- **THEN** the whole page changes its colours at once, without reloading or losing what was typed or filtered

#### Scenario: Catalogue with a theme
- **WHEN** a user with the Soviet theme opens the catalogue
- **THEN** it shows the units of every faction

### Requirement: The theme is chosen in the header
The header SHALL have a theme menu on every page that shows it, on desktop and phone sizes. The menu MUST show the
names of the themes in the language of the user and mark the current one, also for screen readers, and MUST be usable
with the keyboard.

#### Scenario: Opening the menu
- **WHEN** a user opens the theme menu
- **THEN** it lists the three themes with a sample of their colours, and the current one is marked

#### Scenario: On a phone
- **WHEN** a user opens the application on a phone
- **THEN** the theme menu can be reached without opening the navigation

### Requirement: The theme is remembered
The application SHALL keep the chosen theme in the browser and use it from the first image of the next visit. Without a
valid choice it MUST use the Allied theme.

#### Scenario: Coming back
- **WHEN** a user chooses the German theme and opens the application again
- **THEN** it opens with the German theme, without showing another one first

#### Scenario: Settings saved by an earlier version
- **WHEN** the browser keeps the earlier choice of icons, or settings that cannot be read
- **THEN** the application opens with the Allied theme and works normally

#### Scenario: Browser that does not allow saving
- **WHEN** the browser refuses to store the choice
- **THEN** the theme changes anyway until the page is closed

### Requirement: Unit types are shown with NATO symbols
Wherever a unit type has an icon, the application SHALL show its NATO-style symbol, the same in every place. It MUST
NOT offer another set of icons. Only the table of a battle can show the photographs of the units instead.

#### Scenario: Company card and profile
- **WHEN** a user opens the list of companies and one of its profiles
- **THEN** the type of the company is shown with the same symbol as in its diagram

#### Scenario: User who had chosen the drawn icons
- **WHEN** a user who used the drawn icons opens the new version
- **THEN** NATO symbols are shown

### Requirement: The game has its own icons
The application SHALL show an icon beside the names of the values of units and weapons, the resources, the sections of the
application and whatever is added to a roll. The same meaning MUST have the same icon in every place, and different
meanings different ones.

#### Scenario: Modifiers of a shot
- **WHEN** a player sees what is added to a roll
- **THEN** each modifier has its icon, its name, what it means and its value

#### Scenario: The same value in two places
- **WHEN** a user sees the resilience of a unit in the catalogue table, in its profile and in a battle
- **THEN** it has the same icon in all of them

#### Scenario: Navigation on a phone
- **WHEN** a user opens the navigation on a phone
- **THEN** each section has its icon and its name

#### Scenario: Header with little room
- **WHEN** the header has room for the names of the sections but not for their icons
- **THEN** it shows only the names, in one line

### Requirement: Icons accompany the names
The icons of the game SHALL have no background and take their colours from the theme. They MUST NOT replace the name of
what they mean, and MUST be hidden from screen readers. They MUST NOT be used for types of unit, and the printable list
does not have them.

#### Scenario: Changing the theme
- **WHEN** a user chooses another theme
- **THEN** the icons change to its colours, over the same ground as their text

#### Scenario: Screen reader
- **WHEN** a screen reader goes through the values of a unit
- **THEN** it reads each name once, without the icon
