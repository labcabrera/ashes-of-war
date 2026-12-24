## MODIFIED Requirements

### Requirement: Saves are part of the attack
When cover can avoid casualties, the dialog of the dice SHALL ask for all the saves of a shot in one step, after its resilience checks, and say what they need and why. The result of the attack and the log
MUST say how many casualties have been avoided. Without casualties to avoid, the step MUST NOT appear.

#### Scenario: Two casualties in a wood
- **WHEN** a squad in light cover with 3 points of organisation lost rolls two natural 1 in its checks
- **THEN** the dialog asks for two dice that need 3 or more, and the log says how many casualties were avoided

#### Scenario: Close fire
- **WHEN** the shooter is 8 inches or less from the target
- **THEN** no save is asked for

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
- **WHEN** a squad with one casualty and one more point lost recovers with the best rolls
- **THEN** only the counter of its casualty is left

#### Scenario: Battle saved before
- **WHEN** a battle saved with the bars is opened
- **THEN** its units show the counters of what they had lost

### Requirement: Penetration is rolled in its own step
When a shot hits armour, the dialog SHALL ask for one die for each hit before the damage, with what is added to it, the armour and what it needs. The log MUST say what each die gave, and the hit points and the organisation that each hit takes. It MUST NOT ask for them when the target has no armour.

#### Scenario: Two hits on a tank
- **WHEN** an attack hits a tank twice
- **THEN** the dialog asks for two dice of penetration, and then for the damage of those that go through and the resilience of those that do not

#### Scenario: Critical hit
- **WHEN** the damage of a hit is more than 10
- **THEN** its hit points are rolled with a D6 plus 3, and the log says that it was critical and what it took

#### Scenario: Superficial hit
- **WHEN** the damage of a hit is 6 or less
- **THEN** no hit points are rolled for it, and the log says that it took one

#### Scenario: Battle saved before
- **WHEN** a battle whose log has hits without a die of penetration is opened
- **THEN** it is read with its log as it was, and the next hits roll the die

#### Scenario: Critical hit saved before
- **WHEN** a battle whose log has a critical hit that destroyed its target is opened
- **THEN** the log still says so
