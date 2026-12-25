# battle-play Specification

## Purpose
Lets two players prepare, play, save and finish a battle with their lists and maps on the same screen.

## Requirements

### Requirement: A battle is prepared with a map and two lists
A user SHALL be able to start a battle with any ready-made map or map of their own and two saved lists, which may be the same one. The application MUST show the points
of each side, and warn when they differ by more than 10 percent. One of the sides,
either of them, MAY be given to the computer, with its level. At least one side MUST be of a person.

#### Scenario: Without lists
- **WHEN** a user without saved lists opens the page
- **THEN** it explains that lists are needed and leads to the army builder

#### Scenario: Against the computer
- **WHEN** a user gives side B to the computer at the normal level and starts the battle
- **THEN** the battle shows that side B is played by the computer, and the user plays side A

#### Scenario: Only one computer
- **WHEN** side B is of the computer and the user gives it side A
- **THEN** side B goes back to a person

### Requirement: Units that cannot fight yet are left out
Aircraft, medics, mortars and towed or self-propelled artillery SHALL be left out of the battle, and their cost MUST NOT count. The
application MUST name them before the battle starts, with the reason.

#### Scenario: List with a mortar
- **WHEN** a user chooses a list that has a mortar team
- **THEN** the preparation says that it will not take part, and the points of that side do not include it

### Requirement: The initiative decides the zones
Before the deployment each side SHALL roll a D6, again if they tie. The highest has the initiative: it chooses its deployment zone, deploys first and has the first turn.

#### Scenario: Choosing the other zone
- **WHEN** the side with the initiative chooses a zone
- **THEN** the other side gets the other one, and the units of both face the enemy

### Requirement: Sides deploy one unit at a time
Sides SHALL deploy alternately, one unit each time, inside their zone and without overlapping others or impassable ground. When only one side has units left, it MUST place them in a row. The
unit can be moved, turned or changed for another until the player confirms it, and MUST NOT change afterwards. Units SHALL be dragged from the list of available units and on the table. The
application MUST be able to place one unit, or all the remaining ones, by itself. The units of the computer SHALL be placed with its own criteria.

#### Scenario: Different number of units
- **WHEN** a side with four units and one with two deploy, and the first has the initiative
- **THEN** they place them in the order A, B, A, B, A, A

#### Scenario: Outside the zone
- **WHEN** a player drops a unit outside their zone
- **THEN** the unit returns to where it was and the application says why

### Requirement: What can be done is seen before doing it
The application SHALL show, for the chosen unit, how far it can go, and for each target the distance, the modifiers and the chance to hit before shooting. When a
unit or a target cannot be used, it MUST say why.

#### Scenario: Shot without sight
- **WHEN** a player points at an enemy that is behind a building
- **THEN** the application says that the building blocks the sight

### Requirement: Results are explained
Each roll SHALL appear in a log with its dice, its modifiers and its result, in the language of the interface. Rolls MUST NOT change after reloading the page.

#### Scenario: Reloading to try again
- **WHEN** a player reloads the page after a shot
- **THEN** the result of the shot is the same, and so are the next rolls

### Requirement: A movement can be undone
A player SHALL be able to undo their last movements while nothing has been rolled since. What has been rolled MUST NOT be undone. In the movement phase, the last unit that has moved SHALL have an
icon under it that undoes its movement and its turns since then, until another unit moves.

#### Scenario: Movement seen by a unit on watch
- **WHEN** a movement has caused a shot of an enemy on watch
- **THEN** it can no longer be undone

#### Scenario: Another unit moves
- **WHEN** a player moves a unit and then another one
- **THEN** only the second one has the icon

#### Scenario: Another unit has been turned
- **WHEN** a player moves a unit, turns another one and undoes the movement
- **THEN** the first one goes back to its place and the other stays turned

### Requirement: The battle ends with a result
At the end, the application SHALL show who wins, the points of each side and the cost that it has destroyed. A player MUST be able to
concede, after confirming it. Against the computer, it is always the person who concedes.

#### Scenario: Close battle
- **WHEN** a battle ends with the same points for both sides
- **THEN** the result is a draw

#### Scenario: Conceding in the turn of the computer
- **WHEN** the player concedes during the turn of the computer
- **THEN** the computer wins

### Requirement: Battles are kept in the browser
Each battle SHALL be saved after each step, with its own copy of the map and of the units of both lists, apart from lists and maps. A user MUST be able to
continue or delete it. Failed saves MUST be reported. Data that cannot be read MUST be kept until the user discards it, and data of an unknown version MUST NOT be overwritten.

#### Scenario: Editing a list during a battle
- **WHEN** a user changes or deletes a list that is being used in a battle
- **THEN** the battle goes on with the units it started with

#### Scenario: The rules changed
- **WHEN** a battle is continued after the ruleset has a new version
- **THEN** a notice says that values may have changed

#### Scenario: Battle from before the computer
- **WHEN** a battle saved before the computer could play is opened
- **THEN** both sides are of people, and it goes on as it was

### Requirement: The state of the units can be told apart
Units SHALL be drawn with their NATO symbol, or their photograph if the player asks for it, their side, their facing if they have one, and what they have lost: counters for the organisation lost, and for the hit points
counters in infantry and a bar in the others. Sides, states, bars and counters MUST NOT be told apart only by colour.

#### Scenario: Printed in grey
- **WHEN** a battle is seen without colours
- **THEN** the units of each side and the shaken ones can still be recognised, and so can each bar and each kind of counter

### Requirement: Battles are played on a large screen, also with the keyboard
Playing SHALL need a window of 900 pixels or more; in a smaller one the battle and its log MUST be shown without playing. Every step MUST be possible
with the keyboard, with units and targets in lists with names, and results MUST be announced.

#### Scenario: Shooting without a pointer
- **WHEN** a player chooses a unit, a target and a weapon in the lists and confirms with the keyboard
- **THEN** the shot is resolved and its result is announced

### Requirement: Units are moved by dragging them
In the movement phase, choosing a unit that can move SHALL show the zone where it can go at the chosen speed, with the terrain, the enemies and its state taken into account. Dragging the unit to a
place of the zone SHALL move it there by the way that uses least movement. It MUST also be possible to trace the way by hand or with the keyboard
and confirm, and on a touch screen to press a place of the zone and confirm.

#### Scenario: Behind a building
- **WHEN** a player drags a unit to the other side of a building and it has movement enough to go round it
- **THEN** the unit goes round it, and the distance is that of the whole way

#### Scenario: Out of the zone
- **WHEN** a player drags a unit where it cannot get
- **THEN** the unit stays at the last place where it can end in that direction, and moves there when it is dropped

#### Scenario: Without anywhere to go
- **WHEN** a player drags a unit in a direction in which it cannot advance
- **THEN** the unit stays where it was and the application says so

### Requirement: The rules of the chosen unit are shown
The panel of a chosen unit of either side SHALL let the player unfold its game profile: values, movement, armour, weapons and special rules. Each special rule MUST open its explanation without leaving the battle.

#### Scenario: Enemy unit
- **WHEN** a player chooses an enemy unit in the movement phase
- **THEN** its panel has its bars and its profile, without orders for it

### Requirement: Units are turned on the table
The chosen unit SHALL have a handle on the table while its player can turn it. Dragging it MUST show where the unit would look, and releasing it SHALL turn the unit without moving it.

#### Scenario: Turning after moving
- **WHEN** a player has moved a vehicle and drags its handle
- **THEN** the vehicle looks there and stays in its place

#### Scenario: Infantry
- **WHEN** a player turns an infantry unit
- **THEN** its arrow looks there, and it can still shoot in any direction

### Requirement: The chosen unit is deselected on the map
Clicking on the map out of the units SHALL deselect the chosen unit without giving it any order. The targets of its weapons MUST be kept. While a unit is being deployed, clicking places it instead.

#### Scenario: Inside its zone
- **WHEN** a player chooses a unit that can move and clicks on an empty place of its zone
- **THEN** the unit is deselected and stays where it was

### Requirement: Each weapon is given its target
In the combat phase, choosing a unit that can shoot SHALL open a dialog with its weapons, without blocking the table. The weapons without a target MUST be grey and say so. The player SHALL choose a
weapon and then its target, and shoot at once with every weapon that has one. A target MUST be possible to change or take away before shooting.

#### Scenario: Two weapons at two targets
- **WHEN** a player gives a tank to the gun of a unit and infantry to its machine gun, and shoots
- **THEN** each weapon shoots at its target and neither can shoot again in the turn

#### Scenario: Enemy without a weapon chosen
- **WHEN** a player presses an enemy and no weapon is chosen
- **THEN** the application asks for a weapon, and nothing gets a target

#### Scenario: Weapon that can do nothing
- **WHEN** a player gives a tank as a target to a machine gun
- **THEN** the application says why it cannot shoot at it, and the weapon stays without that target

#### Scenario: The enemy is on watch
- **WHEN** the first shot lets an enemy on watch answer
- **THEN** that is decided first, and the other weapons keep their targets

### Requirement: The chosen unit stands out
While a unit of the table is chosen, the other units MUST be dimmed, except its targets and the enemies that its chosen weapon can shoot at. Dimmed units MUST still be
possible to choose.

#### Scenario: Choosing a unit
- **WHEN** a player chooses a unit
- **THEN** the others are dimmed, and it has no circle or light around it

#### Scenario: Choosing a weapon
- **WHEN** a player chooses a weapon of the unit
- **THEN** the enemies that it can shoot at are no longer dimmed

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

### Requirement: Dice are rolled by the players
When something needs dice, the application SHALL open a dialog that says what they are for and what each one needs, and the player SHALL choose between rolling them at random and entering the results.
The results MUST be shown as faces of a six-sided die, with a sign other than colour for those that pass, fail or are rolled again. Everything MUST be possible with the keyboard.
Against the computer, each side SHALL roll its own dice: who shoots, those to hit, of penetration and of damage; the side of the target, its checks and saves; and each side, the morale, the recovery and its die of the initiative.
Those of the computer SHALL be rolled at random without asking, and the player MUST NOT be able to enter them, change them or roll them again.

#### Scenario: Real dice
- **WHEN** a player enters a 5 for a shot that needs 3 or more
- **THEN** the die is shown with its five pips as a pass, and the battle goes on with that result

#### Scenario: Sixes
- **WHEN** some shots roll a 6
- **THEN** the dialog asks for those dice again

#### Scenario: Leaving a roll
- **WHEN** a player closes the dialog of a shot before rolling
- **THEN** nothing has been fired, and once a group has been rolled the dialog can no longer be closed

#### Scenario: Nothing to roll
- **WHEN** a command phase starts and no unit has to check its morale or recover
- **THEN** no dialog is shown

#### Scenario: Shot of the computer
- **WHEN** the computer shoots at a unit of the player
- **THEN** its dice are shown already rolled, and the dialog stops for the player to roll the checks and saves of their unit, at random or entering the results

#### Scenario: Shot at the computer
- **WHEN** the player shoots at a unit of the computer
- **THEN** the player rolls to hit, to penetrate and the damage, and the checks and saves of the target are rolled by themselves

#### Scenario: Shot of the computer that misses
- **WHEN** the computer shoots and nothing is asked of the player
- **THEN** the dialog shows its rolls, and its turn goes on when the player closes it

#### Scenario: Initiative against the computer
- **WHEN** the initiative is rolled against the computer
- **THEN** the player rolls one die and the computer the other

### Requirement: The current phase is always seen
A battle in progress SHALL show its phases as steps over the table, with the current one marked by more than its colour, together with the turn, the side that plays and the player of its list if
it has one. The name of the battle MUST NOT take room over the table.

#### Scenario: Going on to the next phase
- **WHEN** a player goes from movement to actions
- **THEN** the step of the movement is marked as done and that of the actions as the current one

### Requirement: Units to deploy are beside the table
During the deployment the units of each side that are not on the table SHALL be shown with their photograph and their name at a different side of it, without hiding it when it is seen whole. Only those of the side
that deploys can be used.

#### Scenario: Turn of the other side
- **WHEN** side A confirms a unit
- **THEN** the units of side B can be dragged to the table, and those of side A can only be seen

### Requirement: Bonuses of a roll are explained
The dialog of the dice SHALL show, for each roll, every value that is added, their total and the result needed on the die. The values MUST be stacked at one
side with what each one means, and told apart by sign and colour. For a hit on a vehicle it SHALL also show the penetration against the armour.

#### Scenario: Shot with modifiers
- **WHEN** a unit shoots with +2 for its weapon and -1 for cover at a target that is hit with 5
- **THEN** the dialog shows both values, a total bonus of +1 and that 4 or more is needed on the die

### Requirement: The way of shooting is chosen with the dice
When a weapon is fired, the dialog SHALL show its profiles with their shots, ballistic, range, penetration, damage and suppression, and the chance of each one against the target. The player SHALL choose
one before rolling. The profiles that cannot be used MUST say why, and the chosen one MUST stay in sight until the end of the attack.

#### Scenario: Machine gun
- **WHEN** a player fires a machine gun and chooses another way of shooting
- **THEN** the number of dice, the modifiers and what is needed change

### Requirement: Players can add modifiers
Before the first roll of an attack, players SHALL be able to add the modifiers of the rulebook that the application does not already apply: aimed, raised position, exposed target and smoke or dust. The
log MUST say which ones have been added.

#### Scenario: Smoke
- **WHEN** a player adds light smoke to a shot
- **THEN** the shot has a -2 that is marked as added, and what is needed on the die changes

#### Scenario: Already applied
- **WHEN** a unit that has aimed shoots
- **THEN** its +2 is already among the modifiers and cannot be added again

### Requirement: The whole attack is seen
While the dice of an attack are rolled, the dialog SHALL keep the previous steps with their dice and what they needed, and name the phases that can come next. At the end it SHALL show what the attack
has done, before the next weapon.

#### Scenario: Damage after a hit
- **WHEN** a shot penetrates
- **THEN** the dialog asks for the damage under the dice of the shot

#### Scenario: A long attack ends
- **WHEN** the steps of an attack do not fit in the dialog
- **THEN** it opens its result in sight

### Requirement: Dice can be rolled again
Before going on, a player SHALL be able to roll again all the dice of a random roll or only those chosen. When only some are
rolled again, their previous results MUST be shown.

#### Scenario: Some dice
- **WHEN** a player chooses two dice of six and rolls again
- **THEN** only those two change, and each one shows what it had before

### Requirement: Saves are part of the attack
When cover can avoid casualties, the dialog of the dice SHALL ask for all the saves of a shot in one step, after its resilience checks, and say what they need and why. The result of the attack and the log
MUST say how many casualties have been avoided. Without casualties to avoid, the step MUST NOT appear.

#### Scenario: Two casualties in a wood
- **WHEN** a squad in light cover with 3 points of organisation lost rolls two natural 1 in its checks
- **THEN** the dialog asks for two dice that need 3 or more, and the log says how many casualties were avoided

#### Scenario: Close fire
- **WHEN** the shooter is 8 inches or less from the target
- **THEN** no save is asked for

### Requirement: Bonuses against infantry in the open are explained
Before shooting and in the dialog, the modifier for infantry in the open SHALL appear with its value and its reason, and so SHALL the part of the cover that automatic fire does not ignore.
Players MUST NOT be able to add the modifier of an exposed target to one that already has a bonus for being in the open.

#### Scenario: Choosing between modes
- **WHEN** a player compares the modes of a machine gun against infantry in the open
- **THEN** the automatic ones show +5, the precise one +2, and each one its chance to hit

### Requirement: Battles started with earlier rules go on
A battle saved before a change of the rules SHALL still open with its log, its units and its dice, and go on with the new rules. A battle that is already beyond the last turn MUST end when the player who is
playing ends their turn, and not before.

#### Scenario: Battle in its seventh turn
- **WHEN** a user opens a battle saved in its seventh turn, when battles had eight
- **THEN** it can still be played, a notice says that the rules have changed, and it ends at the end of that turn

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
Choosing a unit SHALL open a panel over the table with its name, its orders in the phase, its hit points and the organisation that it has lost, each with its number.
Without a chosen unit there MUST NOT be any panel, except to decide a reaction. The panel MUST NOT hide the chosen unit when it opens, and closing it deselects the unit.

#### Scenario: Damaged tank
- **WHEN** a player chooses a Tiger I with 7 of 11 hit points that has lost 2 points of organisation
- **THEN** the panel shows 7 of 11 hit points and 2 of 6 points of organisation lost, with two counters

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
A button over the table SHALL show and hide how far the units of both sides with the HQ ability are in command, and the choice MUST be remembered. The ranges of each side MUST NOT be told apart only by colour, and MUST NOT get in
the way of the pointer.

#### Scenario: Moving the headquarters
- **WHEN** a player with the ranges shown moves the HQ of a company with a radio
- **THEN** its circle of 24 inches moves with it

### Requirement: Names of the units on the table
A button over the table SHALL show and hide the short name of each unit over it, small and letting the terrain be seen, and the choice MUST be remembered. They are hidden until the player asks for them.

#### Scenario: Looking for a unit
- **WHEN** a player turns the names on and opens the battle again
- **THEN** each unit of the table has its name over it, also with photographs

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

### Requirement: The bonus of command is explained
The dialog of the dice SHALL show the bonus of command of each unit that has it, and the log SHALL say which unit gave it. Battles saved before this rule MUST be readable, with their log as it was.

#### Scenario: Recovery in command
- **WHEN** a unit in command rolls to recover organisation
- **THEN** the dialog shows the bonus and what the die needs, and the log names the command unit

#### Scenario: Battle saved before the rule
- **WHEN** a battle with recoveries in its log, saved by an earlier version, is opened
- **THEN** its log is shown as it was

### Requirement: The rolls of an attack are grouped by phase
The dialog of an attack SHALL show its phases in order: to hit, then armour and hit points, or organisation and casualties,
and the result. The current one MUST be marked by more than its colour, and those already done, pending and not needed MUST be
told apart. Each roll MUST be under the name of its phase.

#### Scenario: Shot at a tank
- **WHEN** a player rolls to penetrate
- **THEN** the phase to hit is marked as done, armour as the current one, and hit points as pending

#### Scenario: Every hit is stopped
- **WHEN** no hit goes through the armour
- **THEN** the result shows that the phase of the hit points was not needed

#### Scenario: Other rolls
- **WHEN** the dice are those of morale, recovery or initiative
- **THEN** no phases of an attack are shown

### Requirement: The cover of the target can be chosen
Before the first roll of an attack, players SHALL be able to choose the cover of the target among none, light, heavy and
entrenched. The one measured on the table MUST be chosen at the start and stay marked. The chosen one MUST decide the modifier to hit, the bonus against
infantry in the open and the saves.

#### Scenario: Better cover than on the table
- **WHEN** a squad is in the open on the table and the players choose heavy cover
- **THEN** the shot has -4 instead of the bonus for being in the open, and its casualties are saved with 2 or more

#### Scenario: Several weapons at the same target
- **WHEN** a unit shoots its next weapon at the same target
- **THEN** the cover chosen for the first one is still chosen

#### Scenario: What was chosen is known
- **WHEN** a shot is resolved with another cover than that of the table
- **THEN** the dialog and the log say which one, and that the players chose it

### Requirement: Free weapons are marked before shooting
In a vehicle with a main gun, the list of weapons SHALL mark those that fire with the main gun without a penalty, with an icon and a text. When the chosen targets make it fire everything, the list MUST say so and MUST give the chances with the penalty, before shooting.
The dialog of the dice and the log MUST show the penalty as one more modifier.

#### Scenario: Coaxial machine gun added
- **WHEN** the main gun of a Tiger I has a target and the player gives another one to the coaxial machine gun
- **THEN** the list warns of the -2 to every weapon, and the chance of the main gun goes down

#### Scenario: Target taken away
- **WHEN** the player takes the target of the coaxial machine gun away
- **THEN** the warning disappears and the main gun has its previous chance

### Requirement: Sixes are repeated once
The dialog SHALL ask at most twice for the dice of a shot. The second die MUST be shown as final, also when it is a 6.

#### Scenario: Two sixes in the dialog
- **WHEN** a player enters a 6 and then another 6 for a shot
- **THEN** the dialog goes on to the effects of the shot, with a total of 12

### Requirement: What the chosen unit sees is shown
The table SHALL show what the chosen unit, of any side, sees from its place, in translucent colours: green where a target would have no cover, and orange where the terrain would give it cover. What it does not see has no colour. While it is dragged or has a
path traced, it SHALL be what it would see from where it would end. It MUST use the same rules of sight and cover as shots.

#### Scenario: Choosing and turning a unit
- **WHEN** a player chooses a unit, or turns it
- **THEN** what it sees from its place is shown, together with its firing angles

#### Scenario: Behind the woods
- **WHEN** a player drags a unit to a place with woods in front of it
- **THEN** the open ground before the woods is green, the woods are orange, and what is behind them has no colour

#### Scenario: No unit is chosen
- **WHEN** the player leaves the chosen unit
- **THEN** the area is no longer shown

### Requirement: Enemies in sight are highlighted
The enemies that the chosen unit sees SHALL be highlighted and not dimmed: in green without cover, and in orange with a broken outline with cover, also when it comes from being dug in. The highlight MUST follow the unit while it is moved, and be part
of the name of each enemy for screen readers. Being in sight does not say that a weapon points at them or reaches them.

#### Scenario: One enemy behind the woods
- **WHEN** a player chooses a unit with an enemy in the open and another behind the woods
- **THEN** only the first one is highlighted

### Requirement: The area seen can be hidden
A button over the table SHALL show and hide what the chosen unit sees and its highlights, and the choice MUST be remembered. The areas with and without cover MUST NOT be told apart only by colour, and MUST NOT get in the way of the pointer.

#### Scenario: Hidden by the player
- **WHEN** a player hides it and opens the battle again
- **THEN** choosing or moving a unit does not show it

### Requirement: Firing angles of the chosen unit
The table SHALL show where the weapons of the chosen unit, of any side, can fire: a ring for every direction, and an angle to the edge of the table for the rest. It MUST use the same rules as shots, and follow the unit while it is moved or turned.
Angles with only machine guns MUST have another stroke. It does not say whether the unit sees a target or reaches it.

#### Scenario: Assault gun
- **WHEN** a player chooses a vehicle whose gun is in the hull
- **THEN** its frontal angle of 90 degrees is shown

#### Scenario: Tank with a machine gun in the hull
- **WHEN** a player chooses a tank with a turret
- **THEN** a ring is shown for the turret, and a frontal angle with another stroke for the machine gun

#### Scenario: Turret that has fired
- **WHEN** the main gun of a KV-1 has fired to one side
- **THEN** the angle of the machine gun in the rear of its turret is only the opposite side

### Requirement: Firing angles can be hidden
A button over the table SHALL show and hide the firing angles, and the choice MUST be remembered. They MUST NOT get in the way of the pointer.

#### Scenario: Hidden by the player
- **WHEN** a player hides them and opens the battle again
- **THEN** choosing a unit does not show them

### Requirement: A layout of objectives is chosen with the map
When a battle is prepared, the player SHALL choose between several layouts of objectives, seen on the map before starting, and the number of turns. Every layout MUST be symmetric for both zones and work on every map, also on those of the user. A battle that has started MUST keep its objectives.

#### Scenario: Changing the map
- **WHEN** a player chooses three objectives in line and then another map
- **THEN** the preview shows them halfway between the zones of the new map

#### Scenario: Exchanging the zones
- **WHEN** the side with the initiative chooses the other zone
- **THEN** the objectives stay where they were, at the same distance from both sides

#### Scenario: Shorter battle
- **WHEN** a player chooses 4 turns and starts the battle
- **THEN** it ends after 4 turns of each side

### Requirement: Objectives are seen on the table
The table SHALL show each objective and which side controls it at that moment, not only by colour. A button MUST show and hide them, another one only their range, and the choices MUST be remembered. Objectives and ranges MUST NOT get in the way of choosing or moving units.

#### Scenario: Arriving at an objective
- **WHEN** a unit ends its movement within the range of an objective without other units
- **THEN** the objective is shown as controlled by its side

#### Scenario: Hiding the range
- **WHEN** a player hides the range and opens another battle
- **THEN** the objectives are shown without their range

#### Scenario: Hiding the objectives
- **WHEN** a player hides the objectives
- **THEN** neither they nor their range are drawn, and they still give the same points

### Requirement: The points of each side are always seen
The points of both sides SHALL always be in sight, with the detail of what gave them in each turn. Each time that a side scores, the log MUST say how many points, for which objectives and why, and it MUST be announced.

#### Scenario: Start of the command phase
- **WHEN** the command phase of a side that controls two objectives starts
- **THEN** its points go up by 20, and the log names both objectives

### Requirement: Battles from before the objectives go on
Battles saved before the objectives existed SHALL be readable, and go on without objectives and with their way of deciding who wins.

#### Scenario: Battle in its third turn
- **WHEN** a battle saved by the previous version is opened
- **THEN** it goes on as it was, without objectives or points

### Requirement: HQs are told apart on the table
A unit with the HQ ability SHALL have a mark with those letters on the table, and its panel MUST say which HQ it is and its distance.

#### Scenario: Command tank among others
- **WHEN** a side has three tanks of the same model and one is the HQ of its company
- **THEN** only that one has the mark

### Requirement: Battles from before the HQ ability go on
Battles saved when HQ was a keyword SHALL be readable, and their command units MUST have the ability of the HQ of a company.

#### Scenario: Battle with a command unit
- **WHEN** a battle with a Kompanietrupp, saved by an earlier version, is opened
- **THEN** it goes on helping the infantry near it
