# Add Soviet and American commands

## Why

Units in command recover organisation better, but the Kompanietrupp is the only unit with a command keyword. Germany, which already recovers with 3+ against 4+, is the only one that can use the rule.

## What Changes

Two infantry units with the role `command`, one JSON file each, with their descriptions in both languages and a short name.

### Historical data (sourced)

| | Soviet rifle company | American rifle company |
|---|---|---|
| Members | 8 in December 1941 (3 officers, starshina, clerk, 2 snipers, messenger); 6 from July 1942 (3 officers and 3 men); 3 from May 1943 (captain, starshina, clerk) | 8 in the command group of February 1944 (captain, executive officer, first sergeant, communication sergeant, bugler, 3 messengers), of 35 in the whole headquarters |
| Weapons | Submachine gun for the commander from the summer of 1943. The source does not give the rest | 7 M1 carbines and 1 M1 rifle |
| Radio | None in the table of the company | SCR-536 inside the company, 6 sets; SCR-300 with the battalion from the end of 1943 |
| Source | [bayonetstrength.uk](https://bayonetstrength.uk/RedArmy/RedArmyRifleBn/Org%20of%20the%20Red%20Army%20Rifle%20Bn%201941-45.pdf) | [battleorder.org](https://www.battleorder.org/post/usa-rifleco-1944), [bayonetstrength.uk](https://bayonetstrength.uk/USArmy/USInfBn/Org%20of%20the%20US%20Inf%20Bn%201940-45.pdf) |

### Game values (approved by the owner on 2026-12-24)

| | Kompanietrupp (now) | Soviet | American |
|---|---|---|---|
| Id | `german-kompanietrupp` | `soviet-union-company-command` | `united-states-company-headquarters` |
| Short name | HQ | HQ | HQ |
| Years | 1939-1945 | 1941-1945 | 1942-1945 |
| Members / hit points / bases | 10 / 3 / 2 | 6 / 3 / 1 | 8 / 3 / 2 |
| Weapons | 2 MP 40, 8 Kar 98k | 2 PPSh-41, 4 Mosin-Nagant | 8 M1 Garand |
| Command | `hq-3-16` | `hq-3-12` | `hq-3-16` |
| Radio | yes | no | yes |
| Resilience / recover / morale | 3 / 3 / 4 | 3 / 4 / 4 | 3 / 4 / 4 |
| Movement | 8 / 15 / 23 | that of the rifle squad | that of the rifle squad |
| Cost | 10 | 7 | 10 |
| Logistics (as the Kompanietrupp) | 4 | 4 | 4 |

### Companies

- The Soviet rifle company gets an optional place for its command (0 to 1), so that the lists already made have no new problems.
- There is no American infantry company: its command can only be used in free companies until there is one.

Out of scope: the M1 carbine as a weapon, section commands, commands in tanks, and an American rifle company.

## Capabilities

### Modified Capabilities

- `historical-catalogue`: each faction with infantry has a company command.

## Impact

- `src/data/infantry`, `src/data/companies/soviet-union`, descriptions and company texts in both languages.
- `tests/fixtures`: values of the catalogue and units of each slot. No published value changes, so the ruleset keeps its version.
