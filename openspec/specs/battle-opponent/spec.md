# battle-opponent Specification

## Purpose

How the computer plays one side of a battle: its levels, what it takes into account to decide, how a person follows its turn and reads its rolls, and what it is never allowed to do.

## Requirements

### Requirement: The computer plays a side by itself
When a side is played by the computer, it SHALL choose its zone, deploy, move, act, shoot, answer with its units on watch and end its phases without help. It MUST only give orders that the rules
allow, and MUST NOT concede, add modifiers or change the cover of a target.

#### Scenario: Turn of the computer
- **WHEN** the player ends the combat phase and the next turn is of the computer
- **THEN** the computer plays its four phases, and the turn goes back to the player

#### Scenario: Computer with the initiative
- **WHEN** the computer wins the initiative
- **THEN** it chooses its zone and deploys its first unit, and then the player deploys theirs

#### Scenario: Unit of the computer on watch
- **WHEN** the player moves a unit in sight of a unit of the computer on watch
- **THEN** the computer shoots or lets it pass, and the player goes on

### Requirement: The computer does not cheat
The computer SHALL use the same rules, values and dice as a person at every level. It MUST NOT know the results of dice that have not been rolled, and its decisions MUST NOT change them.

#### Scenario: Another state of the dice
- **WHEN** the same battle is given to the computer with other dice to come
- **THEN** its decision is the same

### Requirement: The computer weighs what it wins and what it risks
The computer SHALL value its orders by the average cost that they take from the enemy, and the places by the fire that they allow and by that which they receive.

#### Scenario: Side of a heavy tank
- **WHEN** a T-34/76 can shoot at a Tiger I from the front or move to its side with the same risk
- **THEN** it goes to its side

#### Scenario: In front of an anti-tank gun
- **WHEN** a tank can reach two places with the same shot, and only one is in sight of an enemy gun
- **THEN** it goes to the other one

#### Scenario: Damaged target
- **WHEN** two equal tanks are in the same conditions and one is about to be destroyed
- **THEN** it shoots at that one

#### Scenario: Shot that does nothing
- **WHEN** a unit only has targets that its weapons cannot harm
- **THEN** it does not shoot, and it may do an action instead

#### Scenario: Losing near the end
- **WHEN** the computer is losing in the last rounds
- **THEN** it takes more risks than when it is winning

### Requirement: The computer has levels
A player SHALL be able to choose between an easy, a normal and a hard level. They MUST differ only in how the computer decides, with weights that can be adjusted in one place.

#### Scenario: Normal against easy
- **WHEN** both levels play many battles with equal lists, changing sides
- **THEN** the normal one wins more of them

#### Scenario: Hard against normal
- **WHEN** the hard and the normal level play 200 battles or more with equal lists, changing sides
- **THEN** the hard one wins at least 60 percent of those that are not drawn

### Requirement: The hard level plans the battle
At the hard level the computer SHALL compare plans for its whole side by the points that both sides would score until the end of the battle, counting the control that several units win together, the time that they need to arrive and the answer of
the rival. It MUST think again before each order, and its decision MUST depend only on the battle. What it imagines MUST NOT come from the dice of the battle.

#### Scenario: Two units are needed
- **WHEN** a unit of the rival holds an objective, and two units of the computer can reach it but one would only tie
- **THEN** both go to it

#### Scenario: Enough units
- **WHEN** an objective is safe with the units that it already has and another one can be won
- **THEN** the units that are left go to the other one

#### Scenario: Last turn
- **WHEN** it is the last turn and a unit can take an objective from the rival
- **THEN** it goes there, whatever the fire that it would receive later

#### Scenario: Who holds an objective
- **WHEN** a unit can shoot with the same effect at two equal enemies and only one of them gives the control of an objective to the rival
- **THEN** it shoots at that one

#### Scenario: Something changes during the turn
- **WHEN** a unit is destroyed by an enemy on watch
- **THEN** the units that have not moved follow a plan made without it

#### Scenario: Battle without objectives
- **WHEN** a battle saved before the objectives existed goes on
- **THEN** the hard level plays it by the cost that it destroys and loses

### Requirement: The turn of the computer can be followed
Each order of the computer SHALL be seen on the table and explained in the log. The player MUST be able to choose the speed, pause and go on one order at a time, also with the keyboard, and MUST be able to look at the table
and at the units meanwhile. What matters MUST be announced, and there MUST NOT be animations when the system asks for less motion.

#### Scenario: Pausing
- **WHEN** the player pauses the turn of the computer and asks for the next order
- **THEN** only one order is followed, and it stays paused

#### Scenario: Orders to the units of the computer
- **WHEN** it is the turn of the computer
- **THEN** the player can see its units but not give them orders

#### Scenario: The player has a unit on watch
- **WHEN** a unit of the computer moves in sight of a unit of the player on watch
- **THEN** the computer waits until the player shoots or lets it pass

### Requirement: The shots of the computer are read before going on
After each shot of the computer, also on watch, the dialog SHALL show every roll of the attack with what it needed and what it has done, even when the player had nothing to roll. The computer MUST wait until the player closes it.

#### Scenario: A unit is destroyed at once
- **WHEN** a shot of the computer destroys a unit without any roll of the player
- **THEN** the dialog shows the rolls to hit, of penetration and of damage, and the turn goes on when it is closed

### Requirement: The computer never stops a battle
The page MUST answer to the player while the computer decides. If a decision fails, is not allowed or takes more than 5 seconds (20 at the hard level), the battle SHALL go on with a simple valid order. If the computer cannot play
at all, the application MUST say so and let the player take over its side.

#### Scenario: Decision that takes too long
- **WHEN** choosing a shot takes more than 5 seconds
- **THEN** the battle goes on with a simple valid order

### Requirement: A battle against the computer can be continued
A battle left during the turn of the computer SHALL go on from the last order saved, with the same decisions and rolls that it would have had. On a small screen, where battles are only read, the computer MUST NOT play.

#### Scenario: Reloading in its turn
- **WHEN** the player reloads the page during the turn of the computer
- **THEN** the turn goes on from the last order, and what was rolled does not change

### Requirement: A side can be taken over
During a battle against the computer, the player SHALL be able to take over its side, and to give it back.

#### Scenario: A friend arrives
- **WHEN** the player takes over the side of the computer
- **THEN** the battle goes on as one between two people

### Requirement: The computer plays for the objectives
The computer SHALL count the points that a place can win or lose, together with the fire given and received. Its weight for each level MUST be in the data file of the levels. Without enemies left, it goes on moving to score.

#### Scenario: Free objective
- **WHEN** a unit can reach an objective that nobody controls, without enemies in sight
- **THEN** it goes there

#### Scenario: Last unit on an objective
- **WHEN** a unit is the only one that keeps an objective, and another place is only a little better to shoot
- **THEN** it stays
