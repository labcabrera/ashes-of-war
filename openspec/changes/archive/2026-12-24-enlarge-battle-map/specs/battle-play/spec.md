# Spec Delta

## ADDED Requirements

### Requirement: The table takes the room available
During a battle the table SHALL take all the window under the bar of the phases, without a fixed column and without scrolling the page. The list of units, the log and the help of the keys MUST open
over the table when the player asks for them, and the last event of the log MUST always be seen.

#### Scenario: Large screen
- **WHEN** a player opens a battle in a window of 1920 by 1080 pixels
- **THEN** the whole table is seen, at least 1300 pixels wide

#### Scenario: Looking at the log
- **WHEN** a player opens the log and closes it
- **THEN** the table keeps its place and its zoom

### Requirement: The table is zoomed and moved with the pointer
The wheel SHALL zoom towards the pointer, without fixed steps, and dragging with the left button out of the units that can be moved SHALL move the table. The table MUST NOT get out of sight. The
zoom and the movement MUST also be possible with buttons or keys, and a button SHALL show the whole table again.

#### Scenario: Zooming at a village
- **WHEN** a player turns the wheel with the pointer over a building
- **THEN** the table grows and the building stays under the pointer

#### Scenario: Moving the table with a unit chosen
- **WHEN** a player chooses a unit and drags an empty place of the table
- **THEN** the table moves, the unit is still chosen and nothing has been ordered

#### Scenario: Dragging a unit
- **WHEN** a player drags a unit that can move while the table is enlarged
- **THEN** the unit moves and the table does not

### Requirement: The chosen unit has a floating panel
Choosing a unit SHALL open a panel over the table with its name, its orders in the phase and two bars, one for its hit points and one for the organisation that it has left, each with its number.
Without a chosen unit there MUST NOT be any panel, except to decide a reaction. The panel MUST NOT hide the chosen unit when it opens, and closing it deselects the unit.

#### Scenario: Damaged tank
- **WHEN** a player chooses a Tiger I with 7 of 11 hit points that has lost 2 points of organisation
- **THEN** the panel shows a bar with 7 of 11 and another with 4 of 6

#### Scenario: Nothing chosen
- **WHEN** a player clicks on an empty place of the table
- **THEN** the panel disappears

### Requirement: Units that can still do something are marked
The units that can still do something in the phase SHALL have a mark beside them, on the table and in the list, with an icon of what they can do: being placed, moving, an action or shooting. The mark MUST NOT hide
the unit, its facing or its name.

#### Scenario: Unit that has moved
- **WHEN** a unit moves in the movement phase
- **THEN** its mark disappears, and the units that have not moved keep theirs

### Requirement: Command range on the table
A button over the table SHALL show and hide how far the units of both sides with a command keyword are in command, and the choice MUST be remembered. The ranges of each side MUST NOT be told apart only by colour, and MUST NOT get in
the way of the pointer. A keyword without a distance shows nothing. The range is only shown: it does not change any roll.

#### Scenario: Moving the headquarters
- **WHEN** a player with the ranges shown moves a unit with HQ (3/16)
- **THEN** its circle of 16 inches moves with it

### Requirement: Names of the units on the table
A button over the table SHALL show and hide the short name of each unit over it, small and letting the terrain be seen, and the choice MUST be remembered. They are hidden until the player asks for them.

#### Scenario: Looking for a unit
- **WHEN** a player turns the names on and opens the battle again
- **THEN** each unit of the table has its name over it, also with photographs

## MODIFIED Requirements

### Requirement: Units can be shown with photographs
A button over the table SHALL change between the symbols of the units and their photographs, and the choice MUST be remembered. Photographs MUST always be horizontal, with a point that grows from their frame and shows the
facing. The side, the facing, the hit points and the state of each unit MUST still be seen, around the photograph and not over it.

#### Scenario: Coming back
- **WHEN** a player chooses photographs and opens the battle again
- **THEN** the units are shown with photographs

#### Scenario: Photograph that cannot be loaded
- **WHEN** the photograph of a unit cannot be loaded
- **THEN** its symbol is shown

#### Scenario: Turning a unit
- **WHEN** a player turns a unit that is shown with its photograph
- **THEN** the point of its frame goes round the photograph, which stays horizontal

### Requirement: The state of the units can be told apart
Units SHALL be drawn with their NATO symbol, or their photograph if the player asks for it, their side, their facing if they have one, and a bar for their hit points and another for the organisation they have left. Sides,
states and bars MUST NOT be told apart only by colour.

#### Scenario: Printed in grey
- **WHEN** a battle is seen without colours
- **THEN** the units of each side and the shaken ones can still be recognised, and so can each bar

### Requirement: The rules of the chosen unit are shown
The panel of a chosen unit of either side SHALL let the player unfold its game profile: values, movement, armour, weapons and special rules. Each special rule MUST open its explanation without leaving the battle.

#### Scenario: Enemy unit
- **WHEN** a player chooses an enemy unit in the movement phase
- **THEN** its panel has its bars and its profile, without orders for it

### Requirement: Units to deploy are beside the table
During the deployment the units of each side that are not on the table SHALL be shown with their photograph and their name at a different side of it, without hiding it when it is seen whole. Only those of the side
that deploys can be used.

#### Scenario: Turn of the other side
- **WHEN** side A confirms a unit
- **THEN** the units of side B can be dragged to the table, and those of side A can only be seen
