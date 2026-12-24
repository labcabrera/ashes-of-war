# battle-maps Specification

## Purpose
Lets players choose, create and keep the maps where their battles are played, with terrain that affects movement, cover
and sight as the rules say.

## Requirements

### Requirement: Ready-made maps are offered
The application SHALL offer at least four ready-made maps, with name and description in both languages, at least one of
them asymmetric. They MUST be viewable and MUST NOT be changed: to edit one, the user makes a copy.

#### Scenario: Copying a ready-made map
- **WHEN** a user copies the river crossing
- **THEN** a map of their own with the same size, terrain and zones opens in the editor, and the original does not change

### Requirement: Users can create maps
A user SHALL be able to create a map with a name and a size in inches, from 24 to 120 on each side. The size offered MUST
be 72 by 48. Changing the size later MUST keep every element, moving inside those left out of the table.

#### Scenario: New map
- **WHEN** a user creates a map without changing the size offered
- **THEN** an empty table of 72 by 48 inches of open ground opens in the editor

#### Scenario: Smaller table
- **WHEN** a user reduces the width of a map that has a wood at the edge
- **THEN** the wood is still on the table, at its new edge

### Requirement: Terrain can be placed and arranged
The editor SHALL let the user add woods, buildings, ruins, hills, walls, trenches, craters, rivers, roads and bridges, and
move, turn, resize, copy, reorder and delete them. The centre of an element MUST stay on the table.

#### Scenario: Placing a wood
- **WHEN** a user adds a wood, drags it and turns it
- **THEN** it stays where it was left, with its new angle, also after reloading

#### Scenario: Elements one over another
- **WHEN** a user places a bridge over a river and brings it to the front
- **THEN** the bridge is drawn over the river

### Requirement: Roads and rivers follow a line
Roads and rivers SHALL be drawn as a line of two or more points with a width. The user MUST be able to add, move and delete
points.

#### Scenario: Bend in a road
- **WHEN** a user adds a point in the middle of a road and moves it
- **THEN** the road passes through that point and keeps its ends

### Requirement: Terrain has an effect
Each element SHALL have a class of movement (road, cross-country, rough or impassable), a cover (none, light, heavy or
fortified) and whether it blocks sight. It starts with those of its kind, and the user MUST be able to change them in one
element and return to the original ones. Where elements overlap, the one at the front decides the movement.

#### Scenario: Sparse wood
- **WHEN** a user marks one wood as not blocking sight
- **THEN** only that wood changes, and the editor shows that it differs from its kind

#### Scenario: Bridge
- **WHEN** a bridge is in front of a river
- **THEN** the ground at the bridge counts as road, and the rest of the river as impassable

#### Scenario: Outside any element
- **WHEN** a point of the table has no terrain
- **THEN** it counts as cross-country, without cover and without blocking sight

### Requirement: Terrain is recognised without colour
Each kind of terrain SHALL be told apart by its shape or pattern, and not only by its colour, in every theme. The map MUST
have a legend with the kinds it uses and their effect.

#### Scenario: Seen without colour
- **WHEN** a map with woods, ruins and hills is seen in shades of grey
- **THEN** the three can still be told apart

### Requirement: The map has two deployment zones
Each map SHALL have two deployment zones, one for each side, as rectangles that the user can move and resize. Each one MUST
have at least 6 inches on each side and stay on the table. The editor MUST warn when they overlap, without preventing it.

#### Scenario: New map
- **WHEN** a map is created
- **THEN** it has a zone along each long edge, 12 inches deep

#### Scenario: Zones that overlap
- **WHEN** a user moves a zone over the other one
- **THEN** a notice says so and the map can still be saved

### Requirement: The editor helps to be exact
The editor SHALL show a grid in inches. Moving and resizing MUST follow the step chosen by the user, of 1, 1/2 or 1/4 of an inch or free, and turning that of 15, 5 or 1 degree. The steps offered first are 1 inch and 15 degrees. The
position, size and angle of the chosen element MUST also be editable as numbers. The user MUST be able to zoom with the wheel and move the map by dragging it.

#### Scenario: Exact position
- **WHEN** a user types the position and the angle of a building
- **THEN** the building goes there

#### Scenario: Finer steps
- **WHEN** a user chooses steps of 1/4 of an inch and 1 degree, and drags and turns a wall
- **THEN** the wall stops at quarters of an inch and at whole degrees

### Requirement: Changes can be undone
The editor SHALL undo and redo every change made since the map was opened. A drag counts as one change.

#### Scenario: Undoing a deletion
- **WHEN** a user deletes an element and chooses to undo it
- **THEN** the element returns to its place, with its angle, its effects and its order

### Requirement: The editor works without a pointer
Every action of the editor SHALL be possible with the keyboard alone, and the elements MUST be available as a list with
names that a screen reader can announce.

#### Scenario: With the keyboard
- **WHEN** a user picks an element in the list and presses the arrow keys
- **THEN** the element moves one inch each time, and its new position is announced

### Requirement: Small screens show maps without editing
In windows narrower than 900 pixels, a map SHALL be shown whole, with its legend, and the user MUST be able to zoom, copy,
export and delete it. The page MUST say that editing needs a larger screen.

#### Scenario: On a phone
- **WHEN** a user opens one of their maps on a phone
- **THEN** the whole map fits the width of the screen, without editing tools

### Requirement: Maps are kept in the browser
The maps of the user SHALL be saved in the browser after each change, apart from the lists. A failed save MUST be reported
and an export offered. Deleting a map MUST ask for confirmation.

#### Scenario: Coming back
- **WHEN** a user edits a map, closes the browser and returns
- **THEN** the map is as it was left

#### Scenario: Storage is full
- **WHEN** the browser rejects a save
- **THEN** the user is told, the change stays on the screen and the map can be exported

### Requirement: Maps can be exported and imported
Users SHALL be able to export one map, or all of theirs, to a file and import it. Importing MUST add the maps without
replacing any, and say how many could not be read.

#### Scenario: Sharing a map
- **WHEN** a user imports the file of a map made by another person
- **THEN** a new map with the same size, terrain, effects and zones appears

#### Scenario: Another kind of file
- **WHEN** a user imports the file of a list of units
- **THEN** a message says that it has no maps, and nothing changes

### Requirement: Unreadable maps are not lost
Stored maps that cannot be interpreted SHALL be kept until the user decides to discard them, and MUST be downloadable. Data of
an unknown version MUST NOT be overwritten.

#### Scenario: Data from a newer version
- **WHEN** the stored maps have an unknown version
- **THEN** the user is told, can download them, and nothing is saved over them until they are discarded

### Requirement: Terrain has more detail from near
When a map is enlarged, its terrain SHALL be drawn with more detail and its outlines MUST NOT become thicker on the screen. The limits of each element MUST be the same at any zoom.

#### Scenario: Wood from near
- **WHEN** a user enlarges a wood
- **THEN** its trees can be told apart, and its edge stays in the same place of the table

### Requirement: Hills stay behind the rest
Hills SHALL be drawn with a dim tone in every theme, with less contrast than units, their marks and any other terrain, and MUST still be recognised without colour.

#### Scenario: Unit on a hill
- **WHEN** a unit is on a hill
- **THEN** its outline, its symbol and its bars are read as well as on open ground
