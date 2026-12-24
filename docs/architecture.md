# Architecture

Ashes of War is a static single-page application. It has no backend, no accounts and no external services: everything it
needs is in the bundle or beside it, and what users create stays in their browser.

## Layers

```mermaid
flowchart TD
  pages["src/pages<br/>one view for each route"] --> components["src/components<br/>grouped by feature"]
  pages --> hooks["src/hooks<br/>state and persistence"]
  components --> hooks
  components --> data
  hooks --> data["src/data<br/>catalogue, values and maps"]
  hooks --> domain["src/domain<br/>game logic, plain TypeScript"]
  components --> domain
  data --> domain
  hooks --> worker["src/workers<br/>computer opponent"]
  worker --> domain
```

The arrows point to what each layer imports. **`src/domain` imports nothing from the other layers**: neither React, the
DOM nor the data. ESLint enforces it. Whatever the domain needs is given to it as an argument, for example `BattleRules`
with the units, weapons, terrain and values of a battle. That is why the same code runs in the page, in a worker, in the
tests and in the Node scripts.

| Folder | Contents |
| --- | --- |
| `src/domain/schema` | Zod schemas of every kind of data. The types are inferred from them |
| `src/domain/ruleset` | Formulas that calculate the game values. See [Balance design](balance.md) |
| `src/domain/search` | Filters and sorting of the catalogue |
| `src/domain/army` | Army lists: structure, limits, companies and saved format |
| `src/domain/map` | Maps: geometry, editing, undo and saved format |
| `src/domain/battle` | Battles by turns: rules, dice and saved format |
| `src/domain/battle/opponent` | Decisions of the computer. See [Computer opponent](computer-opponent.md) |
| `src/utils` | Helpers of the interface: texts, images, camera, AsciiDoc, and the client of the worker |
| `src/i18n` | Interface texts, and descriptions of units and weapons, in English and Spanish |
| `public/content` | Rules and wiki, in AsciiDoc |

The stack is React 18, TypeScript in strict mode, Vite, Material UI, React Router, react-i18next, Zod and Asciidoctor.js.
The section that the interface calls *Simulator* is `battle` in the code, the addresses (`/battles`) and the saved data.

## Data flow of the catalogue

1. Each unit, weapon and company is a JSON file in `src/data/<kind>/<faction>/`. `catalogue.ts` finds them with
   `import.meta.glob`, so a new file needs no registration.
2. An entry has `historical` (sourced facts), `game` (values set by hand) and `overrides` (exceptions, each with a reason).
3. `deriveCatalogue` applies `ruleset.json` when the application loads, and gives `allUnits` and `allWeapons`.
4. Components read those results. Calculated values are never stored: the schemas reject them.

The application does not validate its own data when it runs. The tests do it for every entry before anything is published.

## Pages and content

`src/App.tsx` declares the routes. The home page, units and weapons are in the main bundle, and the rest loads when it is
first opened. Rules and wiki pages also wait for their text, so Asciidoctor, the largest dependency, only loads with them.

Each `index.json` in `public/content` gives the pages and their order. `src/utils/asciidoc.ts` converts them to HTML in
the browser. That HTML is not sanitised, so only content of this repository can go through it.

## Saved data

Everything is in `localStorage`:

| Key | Contents | Read and written by |
| --- | --- | --- |
| `aow:armies` | Army lists | `useArmyList` |
| `aow:maps` | Maps of the user | `useMaps` |
| `aow:battles` | Battles, each with its own copy of the map | `useBattles` |
| `aow:display-settings` | Theme, view of the battles and speed of the computer | `useDisplaySettings` |
| `aow:ruleset-draft` | Draft of the balance lab | `useRulesetDraft` |
| `aow:i18n-locale` | Language | i18next |

Armies, maps and battles carry a `_version` and follow the same rules, because a mistake here destroys work of the users:

- The domain reads them (`store.ts` in each folder) and migrates earlier versions.
- What cannot be read is kept in `unreadable`, until the user downloads or discards it.
- Data of an unknown version blocks saving, so that an old page never writes over the data of a newer one.
- Changing a saved format needs a new version, a migration and a test.

## Battle engine

A battle is one plain object that can be saved as JSON. There is a single way to change it:

```ts
follows(battle, order, rules): Battle | Refusal
```

It returns the next battle, or the reason why the order is not allowed, and never changes the battle that it receives. The
interface only sends orders and draws the result. This gives undo, saving after each step and a safe computer opponent.

| Module | Answers |
| --- | --- |
| `orders.ts` | What each order does, phases, turns and result |
| `objectives.ts` | Places of the objectives on a map, who controls them, and points |
| `force.ts` | Who takes part, and the deployment |
| `field.ts` | Movement, sight, cover, sides and command |
| `reach.ts` | Where a unit can go, and the way there |
| `fire.ts` | Shots: whether they are possible, their modifiers and their effects |
| `crew.ts` | What a vehicle can fire in the same turn |
| `aims.ts` | Targets given to each weapon before shooting |
| `dice.ts` | Dice, one group at a time |
| `players.ts` | Who plays each side, and whose each die is |
| `history.ts` | Taking back the last movement |

### Phases

```mermaid
flowchart LR
  initiative --> zone --> deployment --> command --> movement --> actions --> combat
  combat -->|next side| command
  combat -->|after 6 rounds| finished
```

A unit on watch can interrupt the movement or the combat of the enemy. The battle then has a `reaction`, and only accepts
`react` or `pass` from the other side until it is resolved. A battle ends after the turns chosen in its preparation,
or when a side concedes or neither has units. If only one has units, it goes on playing its turns to score.

### Dice

Dice come from a seeded generator (mulberry32) whose state is part of the battle, so reloading the page never changes a
roll. The rules ask for them in groups, with `dice.ask`. `followsWith` receives the groups already rolled and, if one is
missing, returns a `RollNeeded` with what it is for. The dialog shows it, takes random or real results, and calls again. The
order starts again from the beginning each time, which is safe because nothing has changed yet.

### Finding a path

`reachOf` searches a grid of half an inch, following the points that use less movement first. From each one it also tries a
straight line from the previous turn, so that paths go in any direction and have few corners. It only looks for paths:
`walk` and `planMove` have the rules of movement, and always have the last word.

### The turn of the computer

```mermaid
sequenceDiagram
  participant Game as BattleGame
  participant Hook as useComputer
  participant Client as opponentClient
  participant Worker as opponent.worker
  Game->>Hook: battle, level
  Hook->>Client: battle without its dice
  Client->>Worker: question
  Worker-->>Client: order
  Client-->>Hook: order, or a simple one if it fails
  Hook->>Game: order, after a pause to follow it
  Game->>Game: followsWith, then save
```

The worker receives the rules once, so the catalogue is not bundled twice. It is asked again after each order.

## Interface

- `src/theme.ts` decides colours, typefaces and movement. Its three themes only differ in their colours.
- Maps and battles are SVG in inches. `MapFrame` moves and zooms by changing the `viewBox`.
- Text always comes from the translation files. A state is never shown only with a colour.
- Editing maps and playing battles need 900 pixels. Everything in them is also possible with the keyboard.

## Tests

| Kind | Where | What it protects |
| --- | --- | --- |
| Data | `tests/data` | Every entry is valid, and the rulebook has the same values as the battles |
| Snapshots | `tests/fixtures` | Game values and the units that fit each slot, so that every change is reviewed |
| Domain | `tests/domain` | Rules, formulas, saved formats, and averages over many battles |
| Interface | `tests/components`, `tests/hooks` | Components and persistence |
| Browser | `e2e` | The production bundle, in desktop and phone sizes |

Vitest does not check types: `pnpm run build` does.

## Releases

CI checks the commits, and runs lint, tests, build and browser tests. Merging `develop` into `master` makes
semantic-release create the version, the tag and the notes from the commits. The site itself is published apart, by hand.
See [`README.md`](../README.md#releases).
