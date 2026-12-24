# Design

## Decisions

**A bonus to the die and not more dice or points.** It helps more the units that have lost more, needs no extra counting on a real table, and never recovers casualties.

**It counts at the moment of recovering**, after morale. A command that has just been shaken or has fled no longer helps, and moving away from it has its price in the next turn.

**Distance between centres**, as `CommandAuras` draws it, so that what is seen is the rule. Sight is not needed.

**A new function `commandOf(battle, unit, rules)`** in `field.ts` returns the nearest unit that has it in command, or nothing. It uses `commandRange` of `src/domain/keywords.ts`, as the drawing does.

**The die keeps the value of the profile as its goal** and the bonus as one of its `parts` (`command`), so that the dialog explains it like the others. `need` is at least 2.

**Saved battles.** The event `recover` has an optional `command` with the id of the unit that helped. Versions 1 to 4 are read as they are: their events do not have it and keep their text.

## Risks

- Germany already recovers better than its enemies, and it is the only one with a command unit. Until the others have theirs, the difference grows.
- With 2+ and a command nearby, suppression lasts little on German infantry. Its casualties are still not recovered. To be reviewed after playing.
