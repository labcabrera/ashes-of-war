## ADDED Requirements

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
