# keyword-reference Specification

## Purpose
Lets a player consult what the keywords of a unit do without leaving the unit, with the same text as the rules.

## Requirements

### Requirement: Keywords open their rule
Each keyword in the profile of a unit and in the comparison of units SHALL open a dialog with its name and its rule. The
rule MUST be the text of its entry in the Keywords chapter, so that both always say the same.

#### Scenario: Consulting a keyword
- **WHEN** a user chooses Radio in the profile of a unit
- **THEN** a dialog shows the rule of Radio and the profile stays behind it

#### Scenario: The rule changes
- **WHEN** a new version changes the entry of a keyword in the rules
- **THEN** the dialog shows the new text without any other change

#### Scenario: Name of the entry
- **WHEN** the entry has another name in the rules, as Low Reliability has
- **THEN** the dialog shows both names

### Requirement: The value of the unit is shown
When a keyword carries a value, the dialog SHALL say which one the unit has. When the rule depends on a value X that the
unit does not have, the dialog MUST say that it is not defined yet.

#### Scenario: Transport
- **WHEN** a user opens the keyword of a unit with Transport (10)
- **THEN** the dialog says that X is 10 for that unit

#### Scenario: Value not defined
- **WHEN** a user opens Reconnaissance, whose rule uses X, in a unit without that value
- **THEN** the dialog says that the value is not defined yet

### Requirement: The dialog moves between keywords
The dialog SHALL list the keywords of the unit, with the current one marked, and show another one when it is chosen.
Links between rules MUST open the other rule in the same dialog, with a way back when the unit does not have it.

#### Scenario: Another keyword of the unit
- **WHEN** a user reading Radio chooses Rare in the dialog
- **THEN** the dialog shows the rule of Rare, from its beginning, without closing

#### Scenario: Link to a keyword that the unit does not have
- **WHEN** a user follows a link in a rule to a keyword that the unit does not have
- **THEN** the dialog shows that rule, without a value of the unit, and offers to return to the previous one

#### Scenario: Unit with one keyword
- **WHEN** the unit has a single keyword
- **THEN** the dialog shows no list to choose from

### Requirement: Pending rules say so
When a keyword has no entry, or its entry has no finished text, the dialog SHALL say that the rule is still to be written.
Paragraphs marked as `TODO` MUST NOT be shown.

#### Scenario: Keyword without an entry
- **WHEN** a user opens Open-topped and the rules have no entry for it
- **THEN** the dialog says that its rule is pending and still offers the units that have it

#### Scenario: Entry with only a mark
- **WHEN** the entry of Medic only says `TODO`
- **THEN** the dialog says that its rule is pending, without showing that word

### Requirement: The dialog leads to the rules and the catalogue
The dialog SHALL link to the entry of the keyword in the rules, when it exists, and to the units that have that keyword.

#### Scenario: Reading it in the rules
- **WHEN** a user chooses to see Radio in the rules
- **THEN** the Keywords chapter opens at the entry of Radio, and going back returns to the unit

#### Scenario: Other units with the keyword
- **WHEN** a user chooses to see the units with Transport (10)
- **THEN** the catalogue opens with every unit that has Transport, whatever its capacity

### Requirement: The dialog can be used on any device
The dialog SHALL be usable with the keyboard and with a screen reader, and on a phone it MUST open from the bottom without
covering the whole page. Closing it MUST return the focus to the keyword that opened it.

#### Scenario: With the keyboard
- **WHEN** a user opens a keyword with the keyboard and presses Escape
- **THEN** the dialog closes and that keyword has the focus

### Requirement: Rules in another language or not available are explained
When the rule is not written in the language of the user, the dialog SHALL say so. When it cannot be loaded, the dialog
MUST show an error and remain usable.

#### Scenario: Reading in English
- **WHEN** a user in English opens a keyword whose rule is only in Spanish
- **THEN** the dialog shows the Spanish text and says that it is the only one available

#### Scenario: Without connection
- **WHEN** the rules cannot be loaded
- **THEN** the dialog shows an error, can be closed, and works on another attempt when the connection returns
