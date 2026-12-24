# Spec Delta

## MODIFIED Requirements

### Requirement: The state of the units can be told apart
Units SHALL be drawn with their NATO symbol, or their photograph if the player asks for it, their side, their facing if they have one, and what they have lost: counters for the organisation lost, and for the hit points
counters in infantry and a bar in the others. Sides, states, bars and counters MUST NOT be told apart only by colour.

#### Scenario: Printed in grey
- **WHEN** a battle is seen without colours
- **THEN** the units of each side and the shaken ones can still be recognised, and so can each bar and each kind of counter

### Requirement: The chosen unit has a floating panel
Choosing a unit SHALL open a panel over the table with its name, its orders in the phase, its hit points and the organisation that it has lost, each with its number.
Without a chosen unit there MUST NOT be any panel, except to decide a reaction. The panel MUST NOT hide the chosen unit when it opens, and closing it deselects the unit.

#### Scenario: Damaged tank
- **WHEN** a player chooses a Tiger I with 7 of 11 hit points that has lost 2 points of organisation
- **THEN** the panel shows 7 of 11 hit points and 2 of 6 points of organisation lost, with two counters

#### Scenario: Nothing chosen
- **WHEN** a player clicks on an empty place of the table
- **THEN** the panel disappears

## ADDED Requirements

### Requirement: Losses are shown with counters
The table and the panel SHALL show one counter for each point of organisation lost, as players would put them beside the unit. In infantry, each casualty MUST be a counter of another colour and shape that also counts as lost organisation,
shown with the hit points that are left. A unit that has lost nothing MUST NOT have counters on the table. Names read aloud MUST say the points lost.

#### Scenario: Squad under fire
- **WHEN** a squad of 6 hit points has lost 5 points of organisation and has one casualty
- **THEN** it shows one counter of casualty, five hit points left and four counters of organisation, and its panel says 5 of 6 points of organisation lost

#### Scenario: Untouched squad
- **WHEN** a squad has lost neither organisation nor hit points
- **THEN** it has nothing under it on the table

#### Scenario: Counters are recovered
- **WHEN** a squad with one casualty and three more points lost recovers with the best rolls
- **THEN** only the counter of its casualty is left

#### Scenario: Battle saved before
- **WHEN** a battle saved with the bars is opened
- **THEN** its units show the counters of what they had lost
