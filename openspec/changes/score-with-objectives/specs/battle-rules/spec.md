## ADDED Requirements

### Requirement: Objectives are controlled with more units
A side SHALL control an objective when it has more units on the table within 6 inches of it, between centres, than the rival. Each unit counts as one, and shaken units MUST NOT count. With the same number of units, nobody controls it.

#### Scenario: More units
- **WHEN** a side has two units within 6 inches of an objective and the rival has one
- **THEN** the first side controls it

#### Scenario: Shaken unit
- **WHEN** each side has two units within 6 inches of an objective, and one of them is shaken
- **THEN** the side without shaken units controls it

#### Scenario: Same number
- **WHEN** both sides have one unit within 6 inches of an objective
- **THEN** nobody controls it

### Requirement: Objectives give points
In its own turn a side SHALL score, for each objective, 10 points if it controls it when its command phase starts, before checking morale; 3 points if it controls it when its turn ends; and 5 points when its turn ends if the rival controlled it when that turn started and no longer does. The last two add up. The range and the points MUST be in the data file of the rules, and the rulebook MUST give the same values.

#### Scenario: Holding an objective
- **WHEN** a side controls an objective at the end of its turn, and still does when its next command phase starts
- **THEN** it scores 3 points, and then 10 more

#### Scenario: Taking it from the rival
- **WHEN** the rival controls an objective at the start of a turn, and the side that plays controls it at the end
- **THEN** it scores 8 points

#### Scenario: Disputing it
- **WHEN** the rival controls an objective at the start of a turn, and both sides have the same units within its range at the end
- **THEN** the side that plays scores 5 points

#### Scenario: Turn of the rival
- **WHEN** a side controls an objective when the turn of the rival ends
- **THEN** it scores nothing at that moment

### Requirement: Destroyed units give points
When a unit is destroyed or flees, the rival SHALL score 1, 2 or 3 points at once, by the cost of the unit: low, medium or high. The limits of cost MUST be in the data file of the rules, and the rulebook MUST give them.

#### Scenario: Infantry squad
- **WHEN** a squad of 10 points of cost is destroyed
- **THEN** the rival scores 1 point

#### Scenario: Heavy tank that flees
- **WHEN** a Tiger I flees after checking its morale
- **THEN** the rival scores 3 points

### Requirement: The battle is played to its last turn
Each side SHALL play the number of turns chosen in the preparation, and the one with more points at the end wins. The same points are a draw. A side without units MUST NOT end the battle: its turns are passed over and the other one goes on. The battle ends at once only if neither side has units, or a side concedes.

#### Scenario: Fewer losses but fewer points
- **WHEN** the last turn ends with 45 points for a side and 60 for the other, which has lost more cost
- **THEN** the side with 60 points wins

#### Scenario: Rival without units
- **WHEN** a side loses its last unit in the third turn of six
- **THEN** the other one plays its remaining turns, scoring for the objectives that it controls

## MODIFIED Requirements

### Requirement: Turns have four phases
Each player SHALL play a whole turn, alternating, with the phases command, movement, actions and combat in that order. The
battle ends after the turns chosen for each player.

#### Scenario: End of a turn
- **WHEN** a player ends their combat phase
- **THEN** the turn of the other player starts with its command phase

#### Scenario: Last turn
- **WHEN** the second player ends the combat phase of their last turn
- **THEN** the battle ends and its result is shown
