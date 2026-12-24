# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: The editor helps to be exact
The editor SHALL show a grid in inches. Moving and resizing MUST follow the step chosen by the user, of 1, 1/2 or 1/4 of an inch or free, and turning that of 15, 5 or 1 degree. The steps offered first are 1 inch and 15 degrees. The
position, size and angle of the chosen element MUST also be editable as numbers. The user MUST be able to zoom with the wheel and move the map by dragging it.

#### Scenario: Exact position
- **WHEN** a user types the position and the angle of a building
- **THEN** the building goes there

#### Scenario: Finer steps
- **WHEN** a user chooses steps of 1/4 of an inch and 1 degree, and drags and turns a wall
- **THEN** the wall stops at quarters of an inch and at whole degrees
