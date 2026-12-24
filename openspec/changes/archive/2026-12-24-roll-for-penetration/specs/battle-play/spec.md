# Spec Delta

## ADDED Requirements

### Requirement: Penetration is rolled in its own step
When a shot hits armour, the dialog SHALL ask for one die for each hit before the damage, with what is added to it, the armour and what it needs. The log MUST say what each die gave. It MUST NOT ask for them when the target has no armour.

#### Scenario: Two hits on a tank
- **WHEN** an attack hits a tank twice
- **THEN** the dialog asks for two dice of penetration, and then for the damage of those that go through and the resilience of those that do not

#### Scenario: Critical hit
- **WHEN** the damage of a hit is more than 10
- **THEN** no hit points are rolled for it, and the log says that the target is destroyed

#### Scenario: Battle saved before
- **WHEN** a battle whose log has hits without a die of penetration is opened
- **THEN** it is read with its log as it was, and the next hits roll the die
